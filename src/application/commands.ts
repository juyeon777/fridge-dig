import type { ItemRepository } from '../data/ItemRepository'
import type { FoodItem } from '../domain/foodState'
import { RuleError, type ItemStatus } from '../domain/item'

/**
 * [Command 패턴] 먹었어요·버렸어요·삭제를 객체로 만들어 실행하고 되돌립니다.
 * - Command: Command
 * - ConcreteCommand: ConsumeCommand, DiscardCommand, RemoveCommand
 * - Receiver: ItemRepository
 * - Invoker: CommandHistory (실행 순서를 기억)
 */
export interface Command {
  readonly label: string
  execute(): Promise<void>
  undo(): Promise<void>
}

type FindFood = (id: string) => FoodItem | undefined

abstract class StatusCommand implements Command {
  abstract readonly label: string
  protected abstract nextStatus(): ItemStatus

  protected readonly food: FoodItem
  private readonly repository: ItemRepository
  private readonly findFood: FindFood

  constructor(repository: ItemRepository, food: FoodItem, findFood: FindFood) {
    this.repository = repository
    this.food = food
    this.findFood = findFood
  }

  async execute() {
    await this.repository.changeStatus(this.food.data.id, this.nextStatus())
  }

  async undo() {
    // 다른 기기에서 이미 되돌렸을 수 있으므로 지금 상태를 다시 확인합니다.
    const current = this.findFood(this.food.data.id)
    if (!current) throw new RuleError('되돌릴 식재료를 찾을 수 없습니다.')
    await this.repository.changeStatus(current.data.id, current.restore())
  }
}

export class ConsumeCommand extends StatusCommand {
  get label() {
    return `${this.food.data.name} · 먹었어요`
  }
  protected nextStatus() {
    return this.food.consume()
  }
}

export class DiscardCommand extends StatusCommand {
  get label() {
    return `${this.food.data.name} · 버렸어요`
  }
  protected nextStatus() {
    return this.food.discard()
  }
}

export class RemoveCommand implements Command {
  private readonly repository: ItemRepository
  private readonly food: FoodItem

  constructor(repository: ItemRepository, food: FoodItem) {
    this.repository = repository
    this.food = food
  }

  get label() {
    return `${this.food.data.name} · 삭제`
  }

  async execute() {
    this.food.remove()
    await this.repository.remove(this.food.data.id)
  }

  async undo() {
    const { name, category, storage, price, purchasedOn, expiresOn } = this.food.data
    await this.repository.add({ name, category, storage, price, purchasedOn, expiresOn })
  }
}

export class CommandHistory {
  private done: Command[] = []

  get lastLabel() {
    return this.done.at(-1)?.label ?? null
  }

  async execute(command: Command) {
    await command.execute()
    // 성공한 명령만 되돌릴 수 있습니다.
    this.done.push(command)
  }

  async undo() {
    const command = this.done.at(-1)
    if (!command) return
    try {
      await command.undo()
      this.forget(command)
    } catch (e) {
      // 되돌릴 수 없게 된 명령은 버리고, 저장 실패라면 다시 시도할 수 있게 남겨둡니다.
      if (e instanceof RuleError) this.forget(command)
      throw e
    }
  }

  private forget(command: Command) {
    this.done = this.done.filter((c) => c !== command)
  }
}
