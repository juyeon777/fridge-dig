import { useState, type FormEvent } from 'react'
import type { PantryFacade } from '../application/PantryFacade'
import { foodFactories } from '../domain/foodFactory'
import type { FoodItem } from '../domain/foodState'
import type { Category, ItemDraft, Storage } from '../domain/item'
import { STORAGE_LABELS } from './labels'
import { usePantryStatus } from './usePantry'

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100'

interface Props {
  pantry: PantryFacade
  editing?: FoodItem
  onDone: () => void
}

function ItemForm({ pantry, editing, onDone }: Props) {
  const { busy } = usePantryStatus(pantry)
  const [draft, setDraft] = useState<ItemDraft>(() =>
    editing ? pantry.draftOf(editing) : pantry.newDraft(),
  )
  const expiryLocked = editing !== undefined && !editing.can('changeExpiry')

  const change = (patch: Partial<ItemDraft>) => setDraft(pantry.changeDraft(draft, patch, editing))

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (await pantry.submit(draft, editing)) {
      setDraft(pantry.newDraft())
      onDone()
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="rounded-2xl bg-white p-4">
      {/* 저장 중 입력한 내용이 초기화로 사라지지 않도록 잠급니다. */}
      <fieldset disabled={busy} className="grid grid-cols-2 gap-2">
        <input
          className={inputClass}
          aria-label="이름"
          placeholder="식재료 이름"
          value={draft.name}
          onChange={(e) => change({ name: e.target.value })}
        />
        <input
          className={inputClass}
          aria-label="가격"
          placeholder="가격(원)"
          inputMode="numeric"
          value={draft.price}
          onChange={(e) => change({ price: e.target.value })}
        />
        <select
          className={inputClass}
          aria-label="분류"
          value={draft.category}
          onChange={(e) => change({ category: e.target.value as Category })}
        >
          {Object.values(foodFactories).map((factory) => (
            <option key={factory.category} value={factory.category}>
              {factory.icon} {factory.label}
            </option>
          ))}
        </select>
        <select
          className={inputClass}
          aria-label="보관"
          value={draft.storage}
          onChange={(e) => change({ storage: e.target.value as Storage })}
        >
          {Object.entries(STORAGE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label className="text-sm">
          구매일
          <input
            type="date"
            className={inputClass}
            value={draft.purchasedOn}
            onChange={(e) => change({ purchasedOn: e.target.value })}
          />
        </label>
        <label className="text-sm">
          소비기한
          <input
            type="date"
            className={inputClass}
            disabled={expiryLocked}
            value={draft.expiresOn}
            onChange={(e) => change({ expiresOn: e.target.value })}
          />
        </label>
        {expiryLocked && (
          <p className="col-span-2 text-sm text-slate-500">
            기한이 지난 식재료는 소비기한을 바꿀 수 없어요.
          </p>
        )}
        <button className="col-span-2 rounded-lg bg-sky-600 py-2 font-semibold text-white disabled:opacity-50">
          {editing ? '수정 저장' : '냉장고에 넣기'}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onDone}
            className="col-span-2 rounded-lg border border-slate-300 py-1 text-sm"
          >
            수정 취소
          </button>
        )}
      </fieldset>
    </form>
  )
}

export default ItemForm
