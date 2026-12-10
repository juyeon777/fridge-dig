import type { PantryFacade } from '../application/PantryFacade'
import { foodFactories } from '../domain/foodFactory'
import type { FoodItem, StateKey } from '../domain/foodState'
import { STORAGE_LABELS } from './labels'
import { usePantryStatus } from './usePantry'

const STATE_COLORS: Record<StateKey, string> = {
  fresh: 'border-emerald-400',
  soon: 'border-amber-400',
  expired: 'border-rose-400',
  consumed: 'border-slate-300',
  discarded: 'border-slate-300',
}

const buttonClass = 'rounded-lg border border-slate-300 px-3 py-1 text-sm disabled:opacity-40'

function dDay(daysLeft: number) {
  if (daysLeft < 0) return `${-daysLeft}일 지남`
  return daysLeft === 0 ? '오늘까지' : `D-${daysLeft}`
}

interface Props {
  pantry: PantryFacade
  food: FoodItem
  onEdit: () => void
}

function ItemCard({ pantry, food, onEdit }: Props) {
  const { busy } = usePantryStatus(pantry)
  const { name, category, storage, unsaved } = food.data

  return (
    <li className={`rounded-xl border-l-4 bg-white p-3 ${STATE_COLORS[food.stateKey]}`}>
      <p className="font-semibold">
        {foodFactories[category].icon} {name}{' '}
        <span className="text-sm font-normal text-slate-500">
          {STORAGE_LABELS[storage]} · {dDay(food.daysLeft)}
        </span>
        {unsaved && <span className="ml-2 text-sm font-normal text-amber-700">저장 중…</span>}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          disabled={busy || !food.can('consume')}
          className={buttonClass}
          onClick={() => void pantry.consume(food)}
        >
          먹었어요
        </button>
        <button
          disabled={busy || !food.can('discard')}
          className={buttonClass}
          onClick={() => void pantry.discard(food)}
        >
          버렸어요
        </button>
        <button disabled={busy || !food.can('edit')} className={buttonClass} onClick={onEdit}>
          수정
        </button>
        <button
          disabled={busy || !food.can('remove')}
          className={buttonClass}
          onClick={() => void pantry.remove(food)}
        >
          삭제
        </button>
      </div>
    </li>
  )
}

export default ItemCard
