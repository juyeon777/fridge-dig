import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import type { Firestore } from 'firebase/firestore'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { FirestoreItemRepository } from '../src/data/FirestoreItemRepository'
import type { ItemSnapshot } from '../src/data/ItemRepository'

let env: RulesTestEnvironment
const repo = (login: string, owner = login) =>
  new FirestoreItemRepository(env.authenticatedContext(login).firestore() as unknown as Firestore, owner)
const content = {
  name: '우유', category: 'dairy', storage: 'fridge', price: 3000,
  purchasedOn: '2026-12-01', expiresOn: '2099-12-31',
} as const

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'fridge-dig-repository-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => env.cleanup())

it('Repository: 실제 Security Rules 아래에서 등록·수정·처리·되돌리기·삭제가 동작한다', async () => {
  const repository = repo('alice')
  let latest: ItemSnapshot = { items: [], hasUnsaved: true }
  const stop = repository.watch((s) => (latest = s), () => {})
  await repository.add(content)
  await vi.waitFor(() => expect(latest.hasUnsaved).toBe(false))
  const { id } = latest.items[0]
  expect(latest.items[0].expiresOn).toBe('2099-12-31')

  await repository.update(id, { ...content, name: '저지방 우유' })
  await repository.changeStatus(id, 'consumed')
  await vi.waitFor(() => expect(latest.items[0]).toMatchObject({ name: '저지방 우유', status: 'consumed' }))
  await repository.changeStatus(id, 'active')
  await repository.remove(id)
  await vi.waitFor(() => expect(latest.items).toHaveLength(0))
  stop()
})

it('Repository: 다른 사용자의 식재료는 볼 수도 추가할 수도 없다', async () => {
  const intruder = repo('bob', 'alice')
  const onError = vi.fn()
  const stop = intruder.watch(() => {}, onError)
  await vi.waitFor(() => expect(onError).toHaveBeenCalled())
  await expect(intruder.add(content)).rejects.toThrow()
  stop()
})
