import { describe, expect, it } from 'vitest'
import { FoodItem } from './foodState'
import { RuleError, type Item } from './item'

const NOW = new Date('2026-12-10T12:00:00+09:00')
const food = (patch: Partial<Item> = {}, now = NOW) =>
  new FoodItem(
    {
      id: '1', name: '우유', category: 'dairy', storage: 'fridge', price: 3000,
      purchasedOn: '2026-12-01', expiresOn: '2026-12-20', status: 'active', resolvedAt: null,
      unsaved: false, ...patch,
    },
    now,
  )

describe('State: 남은 기한에 따른 상태', () => {
  it.each([
    ['2026-12-14', 'fresh'],
    ['2026-12-13', 'soon'],
    ['2026-12-10', 'soon'],
    ['2026-12-09', 'expired'],
  ])('기한 %s → %s', (expiresOn, key) => {
    expect(food({ expiresOn }).stateKey).toBe(key)
  })

  it('한국 시간 자정을 기준으로 만료된다', () => {
    const item = { expiresOn: '2026-12-10' }
    expect(food(item, new Date('2026-12-10T23:59:59+09:00')).stateKey).toBe('soon')
    expect(food(item, new Date('2026-12-11T00:00:00+09:00')).stateKey).toBe('expired')
  })
})

describe('State: 상태별 허용 행동', () => {
  it('신선한 식재료는 소비·폐기·수정·삭제할 수 있다', () => {
    expect(food().consume()).toBe('consumed')
    expect(food().discard()).toBe('discarded')
    expect(food().can('changeExpiry')).toBe(true)
    expect(food().can('remove')).toBe(true)
  })

  it('만료된 식재료는 소비와 기한 변경이 거절되고 폐기만 가능하다', () => {
    const expired = food({ expiresOn: '2026-12-01' })
    expect(() => expired.consume()).toThrow(RuleError)
    expect(() => expired.changeExpiry()).toThrow(RuleError)
    expect(expired.discard()).toBe('discarded')
    expect(expired.can('edit')).toBe(true)
  })

  it.each(['consumed', 'discarded'] as const)('%s 상태는 되돌리기만 가능하다', (status) => {
    const done = food({ status })
    expect(done.restore()).toBe('active')
    for (const action of ['consume', 'discard', 'edit', 'remove'] as const)
      expect(done.can(action)).toBe(false)
  })
})
