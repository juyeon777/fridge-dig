import { addDays } from './day'
import type { Category, Storage } from './item'

/**
 * [Strategy 패턴] 보관 방식마다 다른 소비기한 계산법을 같은 인터페이스로 바꿔 끼웁니다.
 * - Strategy: ExpiryStrategy
 * - ConcreteStrategy: FridgeStrategy, FreezerStrategy, RoomStrategy
 * - Context: ExpiryCalculator
 */
export interface ExpiryStrategy {
  shelfLifeDays(category: Category): number
}

export class FridgeStrategy implements ExpiryStrategy {
  shelfLifeDays(category: Category) {
    const days: Record<Category, number> = {
      meat: 3, seafood: 2, vegetable: 7, fruit: 10, dairy: 10, etc: 14,
    }
    return days[category]
  }
}

export class FreezerStrategy implements ExpiryStrategy {
  // 냉동은 따로 정한 식품 외에는 모두 같은 기간을 적용합니다.
  shelfLifeDays(category: Category) {
    const exceptions: Partial<Record<Category, number>> = { meat: 90, seafood: 60, dairy: 30 }
    return exceptions[category] ?? 180
  }
}

export class RoomStrategy implements ExpiryStrategy {
  // 실온에서 쉽게 상하는 식품은 당일까지만 허용합니다.
  shelfLifeDays(category: Category) {
    if (['meat', 'seafood', 'dairy'].includes(category)) return 0
    if (category === 'vegetable') return 4
    if (category === 'fruit') return 5
    return 60
  }
}

export class ExpiryCalculator {
  private readonly strategies: Record<Storage, ExpiryStrategy>

  constructor(strategies: Record<Storage, ExpiryStrategy>) {
    this.strategies = strategies
  }

  suggest(category: Category, storage: Storage, purchasedOn: string) {
    return addDays(purchasedOn, this.strategies[storage].shelfLifeDays(category))
  }
}

export const expiryCalculator = new ExpiryCalculator({
  fridge: new FridgeStrategy(),
  freezer: new FreezerStrategy(),
  room: new RoomStrategy(),
})
