import { useEffect, useState, type FormEvent } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase'

type Category = 'meat' | 'seafood' | 'vegetable' | 'fruit' | 'dairy' | 'etc'
type Storage = 'fridge' | 'freezer' | 'room'
type Status = 'active' | 'consumed' | 'discarded'

interface Item {
  id: string
  name: string
  category: Category
  storage: Storage
  price: number
  purchasedOn: string
  expiresOn: string
  status: Status
  resolvedAt: Date | null
  unsaved: boolean
}

const CATEGORIES: Record<Category, string> = {
  meat: '🥩 육류',
  seafood: '🐟 해산물',
  vegetable: '🥬 채소',
  fruit: '🍎 과일',
  dairy: '🥛 유제품·달걀',
  etc: '🫙 기타',
}
const STORAGES: Record<Storage, string> = { fridge: '냉장', freezer: '냉동', room: '실온' }

const SAVE_TIMEOUT = 8000
const DAY = 24 * 60 * 60 * 1000
const toDay = (date: Date) => new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10)
// 소비기한 당일(한국 시간)의 마지막 순간
const endOfDay = (day: string) => Timestamp.fromDate(new Date(`${day}T23:59:59.999+09:00`))

function suggestExpiry(category: Category, storage: Storage, purchasedOn: string) {
  let days = 7
  if (storage === 'fridge') {
    if (category === 'meat') days = 3
    else if (category === 'seafood') days = 2
    else if (category === 'vegetable') days = 7
    else if (category === 'fruit') days = 10
    else if (category === 'dairy') days = 10
    else days = 14
  } else if (storage === 'freezer') {
    if (category === 'meat') days = 90
    else if (category === 'seafood') days = 60
    else if (category === 'dairy') days = 30
    else days = 180
  } else {
    if (category === 'meat' || category === 'seafood' || category === 'dairy') days = 0
    else if (category === 'vegetable') days = 4
    else if (category === 'fruit') days = 5
    else days = 60
  }
  return addDays(purchasedOn, days)
}

function emptyForm() {
  const today = toDay(new Date())
  return {
    name: '',
    category: 'vegetable' as Category,
    storage: 'fridge' as Storage,
    price: '',
    purchasedOn: today,
    expiresOn: suggestExpiry('vegetable', 'fridge', today),
  }
}

const inputClass = 'rounded-lg border border-slate-300 bg-white px-3 py-2'
const buttonClass = 'rounded-lg border border-slate-300 px-3 py-1 text-sm disabled:opacity-40'

function PantryPage({ uid }: { uid: string }) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [hasUnsaved, setHasUnsaved] = useState(false)

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'users', uid, 'items'),
        // 서버 저장 여부가 바뀔 때도 알림을 받아 '저장 중' 표시를 갱신합니다.
        { includeMetadataChanges: true },
        (snapshot) => {
          setHasUnsaved(snapshot.metadata.hasPendingWrites)
          setItems(
            snapshot.docs.map((d) => {
              const data = d.data()
              return {
                id: d.id,
                name: data.name,
                category: data.category,
                storage: data.storage,
                price: data.price,
                purchasedOn: data.purchasedOn,
                expiresOn: toDay(data.expiresAt.toDate()),
                status: data.status,
                resolvedAt: data.resolvedAt?.toDate() ?? null,
                unsaved: d.metadata.hasPendingWrites,
              }
            }),
          )
        },
        () => setLoadFailed(true),
      ),
    [uid],
  )

  const editingItem = items?.find((i) => i.id === editingId)
  const expiryLocked = editingItem !== undefined && editingItem.expiresOn < toDay(new Date())

  function change(patch: Partial<typeof form>) {
    const next = { ...form, ...patch }
    if (!expiryLocked && (patch.category || patch.storage || patch.purchasedOn) && next.purchasedOn) {
      next.expiresOn = suggestExpiry(next.category, next.storage, next.purchasedOn)
    }
    setForm(next)
  }

  async function save(action: () => Promise<unknown>) {
    setMessage('')
    if (!navigator.onLine) {
      setMessage('인터넷 연결이 끊겨 저장하지 못했습니다. 연결을 확인해주세요.')
      return false
    }
    setPending(true)
    try {
      const write = action()
      const result = await Promise.race([
        write.then(() => 'saved' as const),
        new Promise<'slow'>((done) => setTimeout(() => done('slow'), SAVE_TIMEOUT)),
      ])
      if (result === 'slow') {
        // 요청은 대기열에 남아 있으므로, 나중에 거절되면 그때 실패를 알립니다.
        write.catch(() => setMessage('저장하지 못했습니다. 잠시 후 다시 시도해주세요.'))
        setMessage('서버 응답이 늦어지고 있습니다. 저장이 끝날 때까지 이 화면을 닫지 마세요.')
      }
      return true
    } catch {
      setMessage('저장하지 못했습니다. 잠시 후 다시 시도해주세요.')
      return false
    } finally {
      setPending(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const name = form.name.trim()
    const price = Number(form.price || 0)
    if (!name) return setMessage('식재료 이름을 입력해주세요.')
    if (name.length > 30) return setMessage('이름은 30자 이내로 입력해주세요.')
    if (!Number.isInteger(price) || price < 0 || price > 1000000)
      return setMessage('가격은 0원 이상 100만원 이하의 정수로 입력해주세요.')
    if (!form.purchasedOn || !form.expiresOn) return setMessage('날짜를 입력해주세요.')
    if (form.purchasedOn > toDay(new Date())) return setMessage('구매일은 미래일 수 없습니다.')
    if (form.expiresOn < form.purchasedOn) return setMessage('소비기한은 구매일 이후여야 합니다.')

    const data = {
      name,
      category: form.category,
      storage: form.storage,
      price,
      purchasedOn: form.purchasedOn,
      expiresAt: endOfDay(form.expiresOn),
    }
    const ok = await save(() =>
      editingId
        ? updateDoc(doc(db, 'users', uid, 'items', editingId), data)
        : addDoc(collection(db, 'users', uid, 'items'), {
            ...data,
            status: 'active',
            resolvedAt: null,
            createdAt: serverTimestamp(),
          }),
    )
    if (ok) {
      setForm(emptyForm())
      setEditingId(null)
    }
  }

  function resolve(item: Item, status: 'consumed' | 'discarded') {
    if (status === 'consumed' && item.expiresOn < toDay(new Date()))
      return setMessage('만료된 식재료는 소비 처리할 수 없습니다.')
    void save(() =>
      updateDoc(doc(db, 'users', uid, 'items', item.id), { status, resolvedAt: serverTimestamp() }),
    )
  }

  if (loadFailed)
    return <p role="alert" className="p-10 text-center text-rose-700">식재료를 불러오지 못했습니다. 새로고침해주세요.</p>
  if (!items) return <p className="p-10 text-center text-slate-500">냉장고를 여는 중…</p>

  const today = toDay(new Date())
  const active = items
    .filter((i) => i.status === 'active')
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))
  const done = items.filter(
    (i) => i.status !== 'active' && i.resolvedAt && toDay(i.resolvedAt).slice(0, 7) === today.slice(0, 7),
  )
  const consumed = done.filter((i) => i.status === 'consumed')
  const wasted = done.filter((i) => i.status === 'discarded').reduce((sum, i) => sum + i.price, 0)

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      {hasUnsaved && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          아직 서버에 저장되지 않은 변경이 있어요. 저장 중…
        </p>
      )}
      <section className="rounded-2xl bg-white p-4">
        <h2 className="font-bold">이번 달 리포트</h2>
        <p>
          소비율 {done.length ? Math.round((consumed.length / done.length) * 100) : 0}% · 버린 금액{' '}
          {wasted.toLocaleString()}원
        </p>
      </section>

      <form onSubmit={handleSubmit} noValidate className="rounded-2xl bg-white p-4">
        {/* 저장 중 입력한 내용이 초기화로 사라지지 않도록 잠급니다. */}
        <fieldset disabled={pending} className="grid grid-cols-2 gap-2">
        <input className={inputClass} aria-label="이름" placeholder="식재료 이름" value={form.name} onChange={(e) => change({ name: e.target.value })} />
        <input className={inputClass} aria-label="가격" placeholder="가격(원)" inputMode="numeric" value={form.price} onChange={(e) => change({ price: e.target.value })} />
        <select className={inputClass} aria-label="분류" value={form.category} onChange={(e) => change({ category: e.target.value as Category })}>
          {Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select className={inputClass} aria-label="보관" value={form.storage} onChange={(e) => change({ storage: e.target.value as Storage })}>
          {Object.entries(STORAGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label className="text-sm">구매일<input type="date" className={`${inputClass} w-full`} value={form.purchasedOn} onChange={(e) => change({ purchasedOn: e.target.value })} /></label>
        <label className="text-sm">소비기한<input type="date" disabled={expiryLocked} className={`${inputClass} w-full disabled:bg-slate-100`} value={form.expiresOn} onChange={(e) => change({ expiresOn: e.target.value })} /></label>
        {expiryLocked && <p className="col-span-2 text-sm text-slate-500">기한이 지난 식재료는 소비기한을 바꿀 수 없어요.</p>}
        <button disabled={pending} className="col-span-2 rounded-lg bg-sky-600 py-2 font-semibold text-white disabled:opacity-50">
          {editingId ? '수정 저장' : '냉장고에 넣기'}
        </button>
        {editingId && (
          <button type="button" className={`${buttonClass} col-span-2`} onClick={() => { setEditingId(null); setForm(emptyForm()) }}>수정 취소</button>
        )}
        {message && <p role="alert" className="col-span-2 text-sm text-rose-700">{message}</p>}
        </fieldset>
      </form>

      {active.length === 0 && <p className="p-6 text-center text-slate-500">냉장고가 텅 비었어요. 첫 식재료를 넣어보세요.</p>}
      <ul className="flex flex-col gap-2">
        {active.map((item) => {
          const left = Math.round((Date.parse(item.expiresOn) - Date.parse(today)) / DAY)
          const color = left < 0 ? 'border-rose-400' : left <= 3 ? 'border-amber-400' : 'border-emerald-400'
          return (
            <li key={item.id} className={`rounded-xl border-l-4 bg-white p-3 ${color}`}>
              <p className="font-semibold">
                {CATEGORIES[item.category].split(' ')[0]} {item.name}{' '}
                <span className="text-sm font-normal text-slate-500">
                  {STORAGES[item.storage]} · {left < 0 ? `${-left}일 지남` : left === 0 ? '오늘까지' : `D-${left}`}
                </span>
                {item.unsaved && <span className="ml-2 text-sm font-normal text-amber-700">저장 중…</span>}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button disabled={pending || left < 0} className={buttonClass} onClick={() => resolve(item, 'consumed')}>먹었어요</button>
                <button disabled={pending} className={buttonClass} onClick={() => resolve(item, 'discarded')}>버렸어요</button>
                <button disabled={pending} className={buttonClass} onClick={() => { setEditingId(item.id); setForm({ ...item, price: String(item.price) }) }}>수정</button>
                <button disabled={pending} className={buttonClass} onClick={() => { if (confirm(`${item.name}을(를) 삭제할까요?`)) void save(() => deleteDoc(doc(db, 'users', uid, 'items', item.id))) }}>삭제</button>
              </div>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

export default PantryPage
