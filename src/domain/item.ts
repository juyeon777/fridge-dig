export type Category = 'meat' | 'seafood' | 'vegetable' | 'fruit' | 'dairy' | 'etc'
export type Storage = 'fridge' | 'freezer' | 'room'
export type ItemStatus = 'active' | 'consumed' | 'discarded'

/** 사용자가 입력해 저장하는 내용 */
export interface ItemContent {
  name: string
  category: Category
  storage: Storage
  price: number
  purchasedOn: string
  expiresOn: string
}

/** 저장된 식재료 */
export interface Item extends ItemContent {
  id: string
  status: ItemStatus
  resolvedAt: Date | null
  unsaved: boolean
}

/** 입력 폼에서 작성 중인 값 */
export interface ItemDraft extends Omit<ItemContent, 'price'> {
  price: string
}

/** 서비스 규칙을 어겼을 때. message를 그대로 화면에 안내합니다. */
export class RuleError extends Error {}
