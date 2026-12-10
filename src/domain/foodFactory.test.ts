import { describe, expect, it } from 'vitest'
import { foodFactories } from './foodFactory'
import type { ItemDraft } from './item'

const NOW = new Date('2026-12-10T12:00:00+09:00')
const draft = (patch: Partial<ItemDraft> = {}): ItemDraft => ({
  ...foodFactories.vegetable.createDraft(NOW), name: '상추', price: '2000', ...patch,
})
const create = (patch: Partial<ItemDraft> = {}) =>
  foodFactories.vegetable.createContent(draft(patch), NOW)

describe('Factory Method: 분류별 초안', () => {
  it('분류에 따라 보관 방식과 소비기한이 달라진다', () => {
    expect(foodFactories.vegetable.createDraft(NOW)).toMatchObject({ storage: 'fridge', expiresOn: '2026-12-17' })
    expect(foodFactories.seafood.createDraft(NOW)).toMatchObject({ storage: 'freezer', expiresOn: '2027-02-08' })
    expect(foodFactories.etc.createDraft(NOW)).toMatchObject({ storage: 'room', expiresOn: '2027-02-08' })
  })
})

describe('Factory Method: 입력 검사', () => {
  it('올바른 초안은 저장할 내용이 된다', () => {
    expect(create({ name: ' 상추 ' })).toMatchObject({ name: '상추', price: 2000, category: 'vegetable' })
    expect(create({ price: '' }).price).toBe(0)
  })

  it.each([
    ['빈 이름', { name: '  ' }, '이름을 입력'],
    ['긴 이름', { name: '가'.repeat(31) }, '30자'],
    ['음수 가격', { price: '-1' }, '가격'],
    ['소수 가격', { price: '1.5' }, '가격'],
    ['문자 가격', { price: '천원' }, '가격'],
    ['너무 큰 가격', { price: '1000001' }, '가격'],
    ['빈 날짜', { expiresOn: '' }, '날짜'],
    ['미래 구매일', { purchasedOn: '2026-12-11' }, '미래'],
    ['구매일보다 이른 기한', { expiresOn: '2026-12-09' }, '구매일 이후'],
  ])('%s은(는) 거절된다', (_, patch, message) => {
    expect(() => create(patch)).toThrow(message)
  })
})
