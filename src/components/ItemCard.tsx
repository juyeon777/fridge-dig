import type { PantryFacade } from '../application/PantryFacade'
import type { FoodItem, StateKey } from '../domain/foodState'
import FoodIcon from './FoodIcon'
import { dDay } from './labels'
import { usePantryStatus } from './usePantry'

const STATE_STYLES: Record<StateKey, { card: string; badge: string }> = {
  fresh: { card: 'border-emerald-300', badge: 'bg-emerald-100 text-emerald-800' },
  soon: { card: 'border-amber-300', badge: 'bg-amber-100 text-amber-800' },
  expired: { card: 'border-rose-300 bg-rose-50/80', badge: 'bg-rose-600 text-white' },
  consumed: { card: 'border-slate-200', badge: 'bg-slate-100 text-slate-600' },
  discarded: { card: 'border-slate-200', badge: 'bg-slate-100 text-slate-600' },
}

const actionClass =
  'whitespace-nowrap rounded-lg px-1 py-1.5 text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-35'
const smallClass =
  'rounded-md px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35'

interface Props {
  pantry: PantryFacade
  food: FoodItem
  onEdit: () => void
  /** 리포트에서 골라 이동해 왔을 때 잠깐 반짝입니다. */
  highlight?: boolean
}

function ItemCard({ pantry, food, onEdit, highlight = false }: Props) {
  const { busy } = usePantryStatus(pantry)
  const { name, category, price, unsaved } = food.data
  const style = STATE_STYLES[food.stateKey]

  return (
    <li
      data-item-id={food.data.id}
      className={`${highlight ? 'flash' : 'pop-in'} group flex w-40 shrink-0 flex-col items-center gap-1.5 rounded-2xl border-b-4 bg-white/90 p-3 text-center shadow-sm ring-1 ring-black/5 transition duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-lg ${style.card}`}
    >
      <FoodIcon name={name} category={category} state={food.stateKey} className="icon-hop" />
      <p className="w-full truncate font-semibold text-slate-800" title={name}>
        {name}
      </p>
      <p className="flex flex-wrap items-center justify-center gap-1 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-bold ${style.badge}`}>
          {dDay(food.daysLeft)}
        </span>
        {price > 0 && <span className="text-slate-400">{price.toLocaleString()}원</span>}
        {unsaved && <span className="font-semibold text-amber-700">저장 중…</span>}
      </p>
      <div className="mt-1 grid w-full grid-cols-2 gap-1">
        <button
          disabled={busy || !food.can('consume')}
          title={food.can('consume') ? undefined : '만료된 식재료는 먹을 수 없어요'}
          className={`${actionClass} bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}
          onClick={() => void pantry.consume(food)}
        >
          먹었어요
        </button>
        <button
          disabled={busy || !food.can('discard')}
          className={`${actionClass} bg-rose-50 text-rose-700 hover:bg-rose-100`}
          onClick={() => void pantry.discard(food)}
        >
          버렸어요
        </button>
      </div>
      <div className="flex gap-1">
        <button disabled={busy || !food.can('edit')} className={smallClass} onClick={onEdit}>
          수정
        </button>
        <button
          disabled={busy || !food.can('remove')}
          className={smallClass}
          onClick={() => void pantry.remove(food)}
        >
          삭제
        </button>
      </div>
    </li>
  )
}

export default ItemCard
