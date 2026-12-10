import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
  type Firestore,
} from 'firebase/firestore'
import type { ItemContent, ItemStatus } from '../domain/item'
import { FirestoreItemAdapter } from './FirestoreItemAdapter'
import type { ItemRepository, ItemSnapshot } from './ItemRepository'

/** 본인의 users/{uid}/items 컬렉션에 식재료를 저장합니다. */
export class FirestoreItemRepository implements ItemRepository {
  private readonly db: Firestore
  private readonly path: string

  constructor(db: Firestore, uid: string) {
    this.db = db
    this.path = `users/${uid}/items`
  }

  watch(onChange: (snapshot: ItemSnapshot) => void, onError: () => void) {
    return onSnapshot(
      collection(this.db, this.path),
      // 서버 저장 여부가 바뀔 때도 알림을 받아 '저장 중' 표시를 갱신합니다.
      { includeMetadataChanges: true },
      (snapshot) =>
        onChange({
          items: snapshot.docs.map((d) => new FirestoreItemAdapter(d)),
          hasUnsaved: snapshot.metadata.hasPendingWrites,
        }),
      onError,
    )
  }

  async add(content: ItemContent) {
    await addDoc(collection(this.db, this.path), FirestoreItemAdapter.toNewFields(content))
  }

  async update(id: string, content: ItemContent) {
    await updateDoc(doc(this.db, this.path, id), FirestoreItemAdapter.toContentFields(content))
  }

  async changeStatus(id: string, status: ItemStatus) {
    await updateDoc(doc(this.db, this.path, id), FirestoreItemAdapter.toStatusFields(status))
  }

  async remove(id: string) {
    await deleteDoc(doc(this.db, this.path, id))
  }
}
