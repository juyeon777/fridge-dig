import { useState, type FormEvent } from 'react'
import type { PantryFacade } from '../application/PantryFacade'
import { foodFactories } from '../domain/foodFactory'
import type { FoodItem } from '../domain/foodState'
import type { Category, ItemDraft, Storage } from '../domain/item'
import FoodIcon from './FoodIcon'
import { STORAGE_LABELS } from './labels'
import { usePantryStatus } from './usePantry'

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200 disabled:bg-slate-100'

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
  const [added, setAdded] = useState('')
  const expiryLocked = editing !== undefined && !editing.can('changeExpiry')

  const change = (patch: Partial<ItemDraft>) => {
    setAdded('')
    setDraft(pantry.changeDraft(draft, patch, editing))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (await pantry.submit(draft, editing)) {
      if (!editing) setAdded(draft.name.trim())
      setDraft(pantry.newDraft())
      onDone()
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ${editing ? 'ring-2 ring-sky-400' : 'ring-black/5'}`}
    >
      {/* 이름을 입력하는 동안 어울리는 아이콘을 미리 보여줍니다. */}
      <div className="mb-3 flex items-center gap-3">
        <FoodIcon name={draft.name} category={draft.category} size={44} />
        <div>
          <h2 className="font-bold text-slate-800">{editing ? '식재료 수정' : '냉장고에 넣기'}</h2>
          <p className="text-xs text-slate-500">소비기한은 분류와 보관 방식에 맞게 제안돼요.</p>
        </div>
      </div>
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
          className={`${inputClass} select-chevron`}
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
          className={`${inputClass} select-chevron`}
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
        <label className="min-w-0 text-sm">
          구매일
          <input
            type="date"
            className={`${inputClass} date-input`}
            value={draft.purchasedOn}
            onChange={(e) => change({ purchasedOn: e.target.value })}
          />
        </label>
        <label className="min-w-0 text-sm">
          소비기한
          <input
            type="date"
            className={`${inputClass} date-input`}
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
        <button className="col-span-2 rounded-xl bg-sky-600 py-2.5 font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50">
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
      <p aria-live="polite" className="mt-2 min-h-5 text-center text-sm font-semibold text-emerald-700">
        {added && `‘${added}’을(를) 냉장고에 넣었어요`}
      </p>
    </form>
  )
}

export default ItemForm
