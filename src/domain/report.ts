import { toDay } from './day'
import type { Item } from './item'

export interface MonthlyReport {
  /** 이번 달에 처리(소비·폐기)한 개수 */
  total: number
  /** 처리한 것 중 먹은 비율(%) */
  consumedRate: number
  /** 버린 금액(원) */
  wasted: number
}

export function monthlyReport(items: readonly Item[], now: Date): MonthlyReport {
  const month = toDay(now).slice(0, 7)
  const done = items.filter(
    (i) => i.status !== 'active' && i.resolvedAt && toDay(i.resolvedAt).slice(0, 7) === month,
  )
  const discarded = done.filter((i) => i.status === 'discarded')
  return {
    total: done.length,
    consumedRate: done.length
      ? Math.round(((done.length - discarded.length) / done.length) * 100)
      : 0,
    wasted: discarded.reduce((sum, i) => sum + i.price, 0),
  }
}
