import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const PATH = 'users/alice/items/milk'
const DAY = 24 * 60 * 60 * 1000
let env: RulesTestEnvironment

const daysLater = (n: number) => Timestamp.fromMillis(Date.now() + n * DAY)
const base = {
  name: '우유', category: 'dairy', storage: 'fridge', price: 3000, purchasedOn: '2026-12-01',
}
const newItem = () => ({
  ...base, expiresAt: daysLater(5), status: 'active', resolvedAt: null, createdAt: serverTimestamp(),
})
const alice = () => doc(env.authenticatedContext('alice').firestore(), PATH)
const bob = () => doc(env.authenticatedContext('bob').firestore(), PATH)
const guest = () => doc(env.unauthenticatedContext().firestore(), PATH)
const seed = (patch: object = {}) =>
  env.withSecurityRulesDisabled((c) =>
    setDoc(doc(c.firestore(), PATH), { ...newItem(), createdAt: Timestamp.now(), ...patch }),
  )

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'fridge-dig-rules-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
beforeEach(() => env.clearFirestore())
afterAll(() => env.cleanup())

describe('비로그인 사용자', () => {
  it('읽기와 쓰기가 모두 거절된다', async () => {
    await seed()
    await assertFails(getDoc(guest()))
    await assertFails(setDoc(guest(), newItem()))
    await assertFails(deleteDoc(guest()))
  })
})

describe('다른 사용자', () => {
  it('읽기·수정·삭제가 거절되고 기존 데이터가 유지된다', async () => {
    await seed()
    await assertFails(getDoc(bob()))
    await assertFails(updateDoc(bob(), { name: '해킹' }))
    await assertFails(deleteDoc(bob()))
    expect((await getDoc(alice())).data()?.name).toBe('우유')
  })
})

describe('본인', () => {
  it('등록·조회·수정·삭제할 수 있다', async () => {
    await assertSucceeds(setDoc(alice(), newItem()))
    await assertSucceeds(getDoc(alice()))
    await assertSucceeds(updateDoc(alice(), { name: '저지방 우유' }))
    await assertSucceeds(deleteDoc(alice()))
  })

  it('잘못된 값은 등록할 수 없다', async () => {
    await assertFails(setDoc(alice(), { ...newItem(), name: '' }))
    await assertFails(setDoc(alice(), { ...newItem(), price: -1 }))
    await assertFails(setDoc(alice(), { ...newItem(), category: 'unknown' }))
    await assertFails(setDoc(alice(), { ...newItem(), status: 'consumed' }))
    await assertFails(setDoc(alice(), { ...newItem(), extra: true }))
  })
})

describe('서비스 규칙', () => {
  const resolve = (status: string) => ({ status, resolvedAt: serverTimestamp() })

  it('기한이 남은 식재료는 소비할 수 있다', async () => {
    await seed()
    await assertSucceeds(updateDoc(alice(), resolve('consumed')))
  })

  it('기한이 지난 식재료는 소비할 수 없고 폐기만 가능하다', async () => {
    await seed({ expiresAt: daysLater(-1) })
    await assertFails(updateDoc(alice(), resolve('consumed')))
    await assertSucceeds(updateDoc(alice(), resolve('discarded')))
  })

  it('기한 연장과 소비를 한 번에 처리해 우회할 수 없다', async () => {
    await seed({ expiresAt: daysLater(-1) })
    await assertFails(updateDoc(alice(), { ...resolve('consumed'), expiresAt: daysLater(5) }))
  })

  it('만료된 식재료는 기한을 바꿀 수 없고 다른 내용은 수정할 수 있다', async () => {
    await seed({ expiresAt: daysLater(-1) })
    await assertFails(updateDoc(alice(), { expiresAt: daysLater(5) }))
    await assertSucceeds(updateDoc(alice(), { name: '오래된 우유' }))
  })

  it('만료 전에는 기한을 바꿀 수 있다', async () => {
    await seed()
    await assertSucceeds(updateDoc(alice(), { expiresAt: daysLater(30) }))
  })

  it('처리한 식재료는 수정·삭제할 수 없고 되돌리기만 가능하다', async () => {
    await seed({ status: 'consumed', resolvedAt: Timestamp.now() })
    await assertFails(updateDoc(alice(), { name: '변경' }))
    await assertFails(deleteDoc(alice()))
    await assertSucceeds(updateDoc(alice(), { status: 'active', resolvedAt: null }))
  })
})
