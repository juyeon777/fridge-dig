import { Timestamp, type QueryDocumentSnapshot } from 'firebase/firestore'
import { describe, expect, it } from 'vitest'
import { FirestoreItemAdapter } from './FirestoreItemAdapter'

const content = {
  name: '우유', category: 'dairy', storage: 'fridge', price: 3000,
  purchasedOn: '2026-12-10', expiresOn: '2026-12-20',
} as const

const docOf = (fields: object, hasPendingWrites = false) =>
  ({ id: 'milk', data: () => fields, metadata: { hasPendingWrites } }) as unknown as QueryDocumentSnapshot

describe('Adapter: Firestore 문서 ↔ Item', () => {
  it('Firestore의 시각을 한국 날짜로 바꿔 읽는다', () => {
    const item = new FirestoreItemAdapter(
      docOf({
        ...content,
        expiresAt: Timestamp.fromDate(new Date('2026-12-20T14:59:59.999Z')),
        status: 'consumed',
        resolvedAt: Timestamp.fromDate(new Date('2026-12-11T00:00:00Z')),
      }, true),
    )
    expect(item.id).toBe('milk')
    expect(item.expiresOn).toBe('2026-12-20')
    expect(item.resolvedAt).toEqual(new Date('2026-12-11T00:00:00Z'))
    expect(item.unsaved).toBe(true)
  })

  it('날짜를 저장했다가 읽어도 그대로다', () => {
    const fields = FirestoreItemAdapter.toContentFields(content)
    expect(fields).not.toHaveProperty('expiresOn')
    expect(new FirestoreItemAdapter(docOf({ ...fields, resolvedAt: null })).expiresOn).toBe('2026-12-20')
  })

  it('보관 중으로 되돌리면 처리 시각을 비운다', () => {
    expect(FirestoreItemAdapter.toStatusFields('active')).toEqual({ status: 'active', resolvedAt: null })
    expect(FirestoreItemAdapter.toStatusFields('consumed').resolvedAt).not.toBeNull()
  })
})
