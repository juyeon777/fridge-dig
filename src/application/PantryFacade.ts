import type { ItemRepository } from '../data/ItemRepository'
import { expiryCalculator } from '../domain/expiry'
import { foodFactories } from '../domain/foodFactory'
import { FoodItem } from '../domain/foodState'
import { RuleError, type Item, type ItemDraft } from '../domain/item'
import { monthlyReport } from '../domain/report'
import { CommandHistory, ConsumeCommand, DiscardCommand, RemoveCommand, type Command } from './commands'
import { Subject } from './Subject'

export interface PantryStore {
  loading: 'loading' | 'ready' | 'error'
  items: readonly Item[]
  hasUnsaved: boolean
}

export interface PantryStatus {
  busy: boolean
  message: string
  undoLabel: string | null
}

const SAVE_TIMEOUT = 8000
const SAVE_FAILED = '저장하지 못했습니다. 잠시 후 다시 시도해주세요.'

/**
 * [Facade 패턴] 화면이 냉장고 기능을 쓰는 단 하나의 창구입니다.
 * - Facade: PantryFacade
 * - Subsystem: FoodFactory, FoodItem, ExpiryCalculator, CommandHistory, ItemRepository
 * - Client: PantryPage와 components의 화면들
 */
export class PantryFacade {
  readonly store = new Subject<PantryStore>({ loading: 'loading', items: [], hasUnsaved: false })
  readonly status = new Subject<PantryStatus>({ busy: false, message: '', undoLabel: null })

  private readonly repository: ItemRepository
  private readonly now: () => Date
  private readonly isOnline: () => boolean
  private readonly history = new CommandHistory()

  constructor(
    repository: ItemRepository,
    now: () => Date = () => new Date(),
    isOnline: () => boolean = () => navigator.onLine,
  ) {
    this.repository = repository
    this.now = now
    this.isOnline = isOnline
  }

  /** 식재료 변경을 받기 시작합니다. 반환된 함수를 부르면 멈춥니다. */
  start() {
    return this.repository.watch(
      (snapshot) => this.store.set({ loading: 'ready', ...snapshot }),
      () => this.store.update({ loading: 'error' }),
    )
  }

  // ── 조회 ──────────────────────────────

  /** 보관 중인 식재료를 기한이 급한 순서로 */
  activeFoods() {
    return this.foods()
      .filter((food) => food.data.status === 'active')
      .sort((a, b) => a.daysLeft - b.daysLeft)
  }

  report() {
    return monthlyReport(this.store.get().items, this.now())
  }

  // ── 입력 ──────────────────────────────

  newDraft(): ItemDraft {
    return foodFactories.vegetable.createDraft(this.now())
  }

  draftOf(food: FoodItem): ItemDraft {
    const { name, category, storage, price, purchasedOn, expiresOn } = food.data
    return { name, category, storage, price: String(price), purchasedOn, expiresOn }
  }

  /** 입력값을 바꾸고, 필요하면 보관 방식과 소비기한을 다시 제안합니다. */
  changeDraft(draft: ItemDraft, patch: Partial<ItemDraft>, editing?: FoodItem): ItemDraft {
    const next = { ...draft, ...patch }
    if (!editing && patch.category) {
      next.storage = foodFactories[patch.category].createDraft(this.now()).storage
    }
    const affectsExpiry = patch.category || patch.storage || patch.purchasedOn
    const locked = editing && !editing.can('changeExpiry')
    if (affectsExpiry && !locked && next.purchasedOn) {
      next.expiresOn = expiryCalculator.suggest(next.category, next.storage, next.purchasedOn)
    }
    return next
  }

  // ── 처리 (성공하면 true) ─────────────────

  submit(draft: ItemDraft, editing?: FoodItem) {
    return this.run(async () => {
      const content = foodFactories[draft.category].createContent(draft, this.now())
      if (!editing) return this.repository.add(content)

      const current = this.find(editing.data.id)
      if (!current) throw new RuleError('이미 삭제된 식재료입니다.')
      current.edit()
      if (content.expiresOn !== current.data.expiresOn) current.changeExpiry()
      return this.repository.update(current.data.id, content)
    })
  }

  consume(food: FoodItem) {
    return this.execute(new ConsumeCommand(this.repository, food, this.find))
  }

  discard(food: FoodItem) {
    return this.execute(new DiscardCommand(this.repository, food, this.find))
  }

  remove(food: FoodItem) {
    return this.execute(new RemoveCommand(this.repository, food))
  }

  undo() {
    return this.run(() => this.history.undo())
  }

  // ── 내부 ──────────────────────────────

  private foods() {
    const now = this.now()
    return this.store.get().items.map((item) => new FoodItem(item, now))
  }

  private readonly find = (id: string) => this.foods().find((food) => food.data.id === id)

  private execute(command: Command) {
    return this.run(() => this.history.execute(command))
  }

  /** 모든 저장 작업이 거치는 공통 절차: 중복 실행·연결·지연·실패 처리 */
  private async run(action: () => Promise<void>): Promise<boolean> {
    if (this.status.get().busy) return false
    this.status.update({ message: '' })
    if (!this.isOnline()) {
      this.status.update({ message: '인터넷 연결이 끊겨 저장하지 못했습니다. 연결을 확인해주세요.' })
      return false
    }

    this.status.update({ busy: true })
    let timer: ReturnType<typeof setTimeout> | undefined
    // 응답이 늦어도 요청은 대기열에 남으므로, 나중에 끝나면 그 결과를 알립니다.
    const write = action().then(
      () => this.finish(''),
      (e: unknown) => this.finish(e instanceof RuleError ? e.message : SAVE_FAILED),
    )
    const slow = new Promise<'slow'>((resolve) => {
      timer = setTimeout(() => resolve('slow'), SAVE_TIMEOUT)
    })
    const result = await Promise.race([write, slow])
    clearTimeout(timer)
    if (result === 'slow') {
      this.status.update({
        busy: false,
        message: '서버 응답이 늦어지고 있습니다. 저장이 끝날 때까지 이 화면을 닫지 마세요.',
      })
      return true
    }
    return result
  }

  private finish(message: string) {
    this.status.set({ busy: false, message, undoLabel: this.history.lastLabel })
    return message === ''
  }
}
