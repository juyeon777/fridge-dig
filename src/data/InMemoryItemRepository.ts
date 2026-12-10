import type { Item, ItemContent, ItemStatus } from '../domain/item'
import type { ItemRepository, ItemSnapshot } from './ItemRepository'

/** Firebase 없이 처리 규칙을 시험하기 위한 저장소입니다. */
export class InMemoryItemRepository implements ItemRepository {
  items: Item[] = []
  private onChange: (snapshot: ItemSnapshot) => void = () => {}
  private nextId = 1
  private readonly now: () => Date

  constructor(now: () => Date) {
    this.now = now
  }

  watch(onChange: (snapshot: ItemSnapshot) => void) {
    this.onChange = onChange
    this.emit()
    return () => {
      this.onChange = () => {}
    }
  }

  async add(content: ItemContent) {
    const id = String(this.nextId++)
    this.items = [...this.items, { ...content, id, status: 'active', resolvedAt: null, unsaved: false }]
    this.emit()
  }

  async update(id: string, content: ItemContent) {
    this.patch(id, content)
  }

  async changeStatus(id: string, status: ItemStatus) {
    this.patch(id, { status, resolvedAt: status === 'active' ? null : this.now() })
  }

  async remove(id: string) {
    this.items = this.items.filter((item) => item.id !== id)
    this.emit()
  }

  private patch(id: string, patch: Partial<Item>) {
    this.items = this.items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    this.emit()
  }

  private emit() {
    this.onChange({ items: this.items, hasUnsaved: false })
  }
}
