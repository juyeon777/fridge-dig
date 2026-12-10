// 날짜는 한국 시간 기준 'YYYY-MM-DD' 문자열로 다룹니다.
const DAY = 24 * 60 * 60 * 1000
const KST_OFFSET = 9 * 60 * 60 * 1000

export const toDay = (date: Date) =>
  new Date(date.getTime() + KST_OFFSET).toISOString().slice(0, 10)

export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY)

/** 그 날(한국 시간)의 마지막 순간 */
export const endOfDay = (day: string) => new Date(`${day}T23:59:59.999+09:00`)
