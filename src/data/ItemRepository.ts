import type { Item, ItemContent, ItemStatus } from '../domain/item'

export interface ItemSnapshot {
  items: Item[]
  /** 아직 서버에 저장되지 않은 변경이 있는지 */
  hasUnsaved: boolean
}

/**
 * [Repository 패턴] 식재료를 어디에 어떻게 저장하는지 감추고, 컬렉션처럼 다루게 합니다.
 * - Repository: ItemRepository (이 파일)
 * - ConcreteRepository: FirestoreItemRepository(실제 서비스), InMemoryItemRepository(테스트)
 */
export interface ItemRepository {
  /** 변경될 때마다 전체 목록을 알립니다. 반환된 함수를 부르면 멈춥니다. */
  watch(onChange: (snapshot: ItemSnapshot) => void, onError: () => void): () => void
  add(content: ItemContent): Promise<void>
  update(id: string, content: ItemContent): Promise<void>
  changeStatus(id: string, status: ItemStatus): Promise<void>
  remove(id: string): Promise<void>
}
