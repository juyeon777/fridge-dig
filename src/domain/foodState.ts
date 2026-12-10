import { daysBetween, toDay } from './day'
import { RuleError, type Item, type ItemStatus } from './item'

/**
 * [State 패턴] 식재료의 상태마다 할 수 있는 행동이 다릅니다.
 * - Context: FoodItem
 * - State: FoodState
 * - ConcreteState: FreshState, SoonState, ExpiredState, ConsumedState, DiscardedState
 */
export type StateKey = 'fresh' | 'soon' | 'expired' | 'consumed' | 'discarded'
export type FoodAction = 'consume' | 'discard' | 'restore' | 'edit' | 'changeExpiry' | 'remove'

const SOON_DAYS = 3

/** 기본은 모두 거절이고, 각 상태가 허용할 행동만 재정의합니다. */
abstract class FoodState {
  abstract readonly key: StateKey

  consume(): ItemStatus {
    throw new RuleError('이미 처리한 식재료입니다.')
  }
  discard(): ItemStatus {
    throw new RuleError('이미 처리한 식재료입니다.')
  }
  restore(): ItemStatus {
    throw new RuleError('보관 중인 식재료는 되돌릴 수 없습니다.')
  }
  edit(): void {
    throw new RuleError('이미 처리한 식재료는 수정할 수 없습니다.')
  }
  changeExpiry(): void {
    throw new RuleError('이미 처리한 식재료는 수정할 수 없습니다.')
  }
  remove(): void {
    throw new RuleError('리포트에 쓰이는 처리 기록은 삭제할 수 없습니다.')
  }
}

class FreshState extends FoodState {
  readonly key: StateKey = 'fresh'
  override consume(): ItemStatus {
    return 'consumed'
  }
  override discard(): ItemStatus {
    return 'discarded'
  }
  override edit() {}
  override changeExpiry() {}
  override remove() {}
}

class SoonState extends FreshState {
  override readonly key: StateKey = 'soon'
}

class ExpiredState extends FreshState {
  override readonly key: StateKey = 'expired'
  override consume(): ItemStatus {
    throw new RuleError('만료된 식재료는 소비 처리할 수 없습니다.')
  }
  override changeExpiry() {
    throw new RuleError('기한이 지난 식재료는 소비기한을 바꿀 수 없습니다.')
  }
}

class ConsumedState extends FoodState {
  readonly key: StateKey = 'consumed'
  override restore(): ItemStatus {
    return 'active'
  }
}

class DiscardedState extends FoodState {
  readonly key: StateKey = 'discarded'
  override restore(): ItemStatus {
    return 'active'
  }
}

export class FoodItem {
  readonly data: Item
  readonly daysLeft: number
  private readonly state: FoodState

  constructor(data: Item, now: Date) {
    this.data = data
    this.daysLeft = daysBetween(toDay(now), data.expiresOn)
    this.state = this.resolveState()
  }

  private resolveState(): FoodState {
    if (this.data.status === 'consumed') return new ConsumedState()
    if (this.data.status === 'discarded') return new DiscardedState()
    if (this.daysLeft < 0) return new ExpiredState()
    if (this.daysLeft <= SOON_DAYS) return new SoonState()
    return new FreshState()
  }

  get stateKey() {
    return this.state.key
  }

  // 조건문 없이 현재 상태 객체에 위임합니다. 허용되지 않으면 RuleError가 발생합니다.
  consume() {
    return this.state.consume()
  }
  discard() {
    return this.state.discard()
  }
  restore() {
    return this.state.restore()
  }
  edit() {
    this.state.edit()
  }
  changeExpiry() {
    this.state.changeExpiry()
  }
  remove() {
    this.state.remove()
  }

  /** 버튼 활성화처럼 실행 전에 가능 여부만 알고 싶을 때 사용합니다. */
  can(action: FoodAction) {
    try {
      this.state[action]()
      return true
    } catch {
      return false
    }
  }
}
