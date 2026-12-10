import type { Storage } from '../domain/item'

export const STORAGE_LABELS: Record<Storage, string> = {
  fridge: '냉장',
  freezer: '냉동',
  room: '실온',
}
