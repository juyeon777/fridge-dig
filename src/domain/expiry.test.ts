import { describe, expect, it } from 'vitest'
import { ExpiryCalculator, expiryCalculator, FridgeStrategy, RoomStrategy } from './expiry'

describe('Strategy: 보관 방식별 소비기한', () => {
  it('같은 식재료도 보관 방식에 따라 기한이 달라진다', () => {
    expect(expiryCalculator.suggest('meat', 'fridge', '2026-12-10')).toBe('2026-12-13')
    expect(expiryCalculator.suggest('meat', 'freezer', '2026-12-10')).toBe('2027-03-10')
    expect(expiryCalculator.suggest('meat', 'room', '2026-12-10')).toBe('2026-12-10')
  })

  it('윤년과 월말을 넘겨 계산한다', () => {
    expect(expiryCalculator.suggest('seafood', 'fridge', '2028-02-28')).toBe('2028-03-01')
  })

  it('계산기를 고치지 않고 전략만 바꿔 끼울 수 있다', () => {
    const custom = new ExpiryCalculator({
      fridge: new FridgeStrategy(),
      freezer: { shelfLifeDays: () => 1 },
      room: new RoomStrategy(),
    })
    expect(custom.suggest('etc', 'freezer', '2026-12-10')).toBe('2026-12-11')
  })
})
