import type { Storage } from '../domain/item'

export const STORAGE_LABELS: Record<Storage, string> = {
  fridge: '냉장',
  freezer: '냉동',
  room: '실온',
}

/** 남은 날수를 화면 문구로: D-3, 오늘까지, 2일 지남 */
export function dDay(daysLeft: number) {
  if (daysLeft < 0) return `${-daysLeft}일 지남`
  return daysLeft === 0 ? '오늘까지' : `D-${daysLeft}`
}
