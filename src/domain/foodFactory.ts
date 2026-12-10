import { toDay } from './day'
import { expiryCalculator, type ExpiryCalculator } from './expiry'
import {
  RuleError,
  type Category,
  type ItemContent,
  type ItemDraft,
  type Storage,
} from './item'

/**
 * [Factory Method 패턴] 분류마다 알맞은 기본값을 가진 식재료를 만듭니다.
 * - Creator: FoodFactory (생성 순서와 입력 검사를 공통으로 처리)
 * - ConcreteCreator: MeatFactory, SeafoodFactory … (분류별로 달라지는 부분만 정의)
 * - Product: ItemDraft(입력 초안), ItemContent(검사를 통과한 저장 내용)
 */
export abstract class FoodFactory {
  abstract readonly category: Category
  abstract readonly label: string
  abstract readonly icon: string
  protected abstract defaultStorage(): Storage

  private readonly calculator: ExpiryCalculator

  constructor(calculator: ExpiryCalculator) {
    this.calculator = calculator
  }

  /** 분류에 맞는 보관 방식과 소비기한이 채워진 초안 */
  createDraft(now: Date, purchasedOn = toDay(now)): ItemDraft {
    const storage = this.defaultStorage()
    return {
      name: '',
      category: this.category,
      storage,
      price: '',
      purchasedOn,
      expiresOn: this.calculator.suggest(this.category, storage, purchasedOn),
    }
  }

  /** 초안을 검사해 저장할 내용으로 만듭니다. 잘못된 값이면 RuleError가 발생합니다. */
  createContent(draft: ItemDraft, now: Date): ItemContent {
    const name = draft.name.trim()
    const price = Number(draft.price || 0)
    if (!name) throw new RuleError('식재료 이름을 입력해주세요.')
    if (name.length > 30) throw new RuleError('이름은 30자 이내로 입력해주세요.')
    if (!Number.isInteger(price) || price < 0 || price > 1000000)
      throw new RuleError('가격은 0원 이상 100만원 이하의 정수로 입력해주세요.')
    if (!draft.purchasedOn || !draft.expiresOn) throw new RuleError('날짜를 입력해주세요.')
    if (draft.purchasedOn > toDay(now)) throw new RuleError('구매일은 미래일 수 없습니다.')
    if (draft.expiresOn < draft.purchasedOn)
      throw new RuleError('소비기한은 구매일 이후여야 합니다.')
    return {
      name,
      category: this.category,
      storage: draft.storage,
      price,
      purchasedOn: draft.purchasedOn,
      expiresOn: draft.expiresOn,
    }
  }
}

class MeatFactory extends FoodFactory {
  readonly category = 'meat'
  readonly label = '육류'
  readonly icon = '🥩'
  protected defaultStorage(): Storage {
    return 'fridge'
  }
}

class SeafoodFactory extends FoodFactory {
  readonly category = 'seafood'
  readonly label = '해산물'
  readonly icon = '🐟'
  protected defaultStorage(): Storage {
    return 'freezer'
  }
}

class VegetableFactory extends FoodFactory {
  readonly category = 'vegetable'
  readonly label = '채소'
  readonly icon = '🥬'
  protected defaultStorage(): Storage {
    return 'fridge'
  }
}

class FruitFactory extends FoodFactory {
  readonly category = 'fruit'
  readonly label = '과일'
  readonly icon = '🍎'
  protected defaultStorage(): Storage {
    return 'fridge'
  }
}

class DairyFactory extends FoodFactory {
  readonly category = 'dairy'
  readonly label = '유제품·달걀'
  readonly icon = '🥛'
  protected defaultStorage(): Storage {
    return 'fridge'
  }
}

class EtcFactory extends FoodFactory {
  readonly category = 'etc'
  readonly label = '기타'
  readonly icon = '🫙'
  protected defaultStorage(): Storage {
    return 'room'
  }
}

export const foodFactories: Record<Category, FoodFactory> = {
  meat: new MeatFactory(expiryCalculator),
  seafood: new SeafoodFactory(expiryCalculator),
  vegetable: new VegetableFactory(expiryCalculator),
  fruit: new FruitFactory(expiryCalculator),
  dairy: new DairyFactory(expiryCalculator),
  etc: new EtcFactory(expiryCalculator),
}
