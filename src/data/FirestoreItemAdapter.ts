import {
  serverTimestamp,
  Timestamp,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { endOfDay, toDay } from '../domain/day'
import type { Category, Item, ItemContent, ItemStatus, Storage } from '../domain/item'

/**
 * [Adapter 패턴] Firestore 문서를 앱이 쓰는 Item 모양으로 맞춥니다.
 * - Target: Item
 * - Adaptee: QueryDocumentSnapshot (Timestamp, metadata 등 Firestore 고유 형식)
 * - Adapter: FirestoreItemAdapter
 */
export class FirestoreItemAdapter implements Item {
  private readonly source: QueryDocumentSnapshot
  private readonly fields: DocumentData

  constructor(source: QueryDocumentSnapshot) {
    this.source = source
    this.fields = source.data()
  }

  get id() {
    return this.source.id
  }
  get name(): string {
    return this.fields.name
  }
  get category(): Category {
    return this.fields.category
  }
  get storage(): Storage {
    return this.fields.storage
  }
  get price(): number {
    return this.fields.price
  }
  get purchasedOn(): string {
    return this.fields.purchasedOn
  }
  get expiresOn() {
    return toDay((this.fields.expiresAt as Timestamp).toDate())
  }
  get status(): ItemStatus {
    return this.fields.status
  }
  get resolvedAt(): Date | null {
    // 서버 시각이 확정되기 전에는 null입니다.
    return (this.fields.resolvedAt as Timestamp | null)?.toDate() ?? null
  }
  get unsaved() {
    return this.source.metadata.hasPendingWrites
  }

  // 반대 방향: 앱의 값을 Firestore 필드로 바꿉니다.
  static toContentFields({ expiresOn, ...content }: ItemContent) {
    return { ...content, expiresAt: Timestamp.fromDate(endOfDay(expiresOn)) }
  }

  static toNewFields(content: ItemContent) {
    return {
      ...FirestoreItemAdapter.toContentFields(content),
      ...FirestoreItemAdapter.toStatusFields('active'),
      createdAt: serverTimestamp(),
    }
  }

  static toStatusFields(status: ItemStatus) {
    return { status, resolvedAt: status === 'active' ? null : serverTimestamp() }
  }
}
