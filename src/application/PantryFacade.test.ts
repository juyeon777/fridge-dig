import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryItemRepository } from '../data/InMemoryItemRepository'
import { PantryFacade } from './PantryFacade'

let now: Date
let online: boolean
let repository: InMemoryItemRepository
let pantry: PantryFacade

const add = (name: string, patch: object = {}) =>
  pantry.submit({ ...pantry.newDraft(), name, price: '1000', ...patch })
const food = (name: string) => pantry.activeFoods().find((f) => f.data.name === name)!
const message = () => pantry.status.get().message

beforeEach(() => {
  now = new Date('2026-12-10T12:00:00+09:00')
  online = true
  repository = new InMemoryItemRepository(() => now)
  pantry = new PantryFacade(repository, () => now, () => online)
  pantry.start()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Facade: 냉장고 사용 흐름', () => {
  it('넣기 → 먹기·버리기 → 리포트 → 되돌리기가 이어진다', async () => {
    await add('상추')
    await add('양파', { price: '3200' })
    expect(await pantry.consume(food('상추'))).toBe(true)
    await pantry.discard(food('양파'))
    expect(pantry.report()).toEqual({ total: 2, consumedRate: 50, wasted: 3200 })
    expect(pantry.status.get().undoLabel).toBe('양파 · 버렸어요')

    await pantry.undo()
    expect(pantry.report()).toEqual({ total: 1, consumedRate: 100, wasted: 0 })
    expect(food('양파')).toBeDefined()
  })

  it('지난달 기록은 이번 달 리포트에서 빠진다', async () => {
    await add('상추')
    await pantry.discard(food('상추'))
    now = new Date('2027-01-01T00:00:00+09:00')
    expect(pantry.report().total).toBe(0)
  })

  it('급한 식재료가 먼저 나온다', async () => {
    await add('늦은것', { expiresOn: '2026-12-30' })
    await add('급한것', { expiresOn: '2026-12-11' })
    expect(pantry.activeFoods().map((f) => f.data.name)).toEqual(['급한것', '늦은것'])
  })
})

describe('Facade: 서비스 규칙과 실패 처리', () => {
  it('만료되면 소비와 기한 변경을 거절하고 이유를 알린다', async () => {
    await add('두부', { expiresOn: '2026-12-11' })
    now = new Date('2026-12-12T09:00:00+09:00')
    expect(await pantry.consume(food('두부'))).toBe(false)
    expect(message()).toContain('만료')
    const draft = { ...pantry.draftOf(food('두부')), expiresOn: '2026-12-30' }
    expect(await pantry.submit(draft, food('두부'))).toBe(false)
    expect(message()).toContain('소비기한')
    expect(food('두부').data.expiresOn).toBe('2026-12-11')
  })

  it('잘못된 입력은 저장하지 않는다', async () => {
    expect(await add('')).toBe(false)
    expect(repository.items).toHaveLength(0)
  })

  it('오프라인이면 저장하지 않고 알린다', async () => {
    online = false
    expect(await add('상추')).toBe(false)
    expect(message()).toContain('인터넷')
    expect(repository.items).toHaveLength(0)
  })

  it('저장에 실패하면 성공으로 표시하지 않는다', async () => {
    vi.spyOn(repository, 'add').mockRejectedValue(new Error('permission-denied'))
    expect(await add('상추')).toBe(false)
    expect(message()).toContain('저장하지 못했습니다')
  })

  it('저장 중에는 중복 실행을 막는다', async () => {
    const results = await Promise.all([add('상추'), add('상추')])
    expect(results).toEqual([true, false])
    expect(repository.items).toHaveLength(1)
  })

  it('응답이 늦으면 안내하고, 나중에 실패하면 실패를 알린다', async () => {
    vi.useFakeTimers()
    let reject: (reason: Error) => void = () => {}
    vi.spyOn(repository, 'add').mockReturnValue(new Promise((...[, r]) => (reject = r)))
    const result = add('상추')
    await vi.advanceTimersByTimeAsync(8000)
    expect(await result).toBe(true)
    expect(message()).toContain('늦어지고')
    reject(new Error('denied'))
    await vi.advanceTimersByTimeAsync(0)
    expect(message()).toContain('저장하지 못했습니다')
  })
})

describe('Facade: 입력 제안', () => {
  it('분류를 바꾸면 보관 방식과 기한을 제안한다', () => {
    expect(pantry.changeDraft(pantry.newDraft(), { category: 'seafood' })).toMatchObject({
      storage: 'freezer', expiresOn: '2027-02-08',
    })
  })

  it('이름만 바꾸면 직접 고른 기한을 유지한다', () => {
    const draft = { ...pantry.newDraft(), expiresOn: '2026-12-25' }
    expect(pantry.changeDraft(draft, { name: '무' }).expiresOn).toBe('2026-12-25')
  })
})
