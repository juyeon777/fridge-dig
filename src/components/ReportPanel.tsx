import type { PantryFacade } from '../application/PantryFacade'
import { foodIcon } from '../domain/foodIcon'
import type { FoodItem } from '../domain/foodState'
import { dDay } from './labels'
import { usePantryStore } from './usePantry'

interface Props {
  pantry: PantryFacade
  /** 식재료를 누르면 냉장고에서 그 식재료를 보여줍니다. */
  onPick: (food: FoodItem) => void
}

function ReportPanel({ pantry, onPick }: Props) {
  usePantryStore(pantry)
  const { total, consumedRate, wasted } = pantry.report()
  // 기한이 급한 순서(이미 지난 것부터)로 정렬되어 있습니다.
  const attention = pantry
    .activeFoods()
    .filter((food) => food.stateKey === 'soon' || food.stateKey === 'expired')
  const urgent = attention.filter((food) => food.stateKey === 'soon').length
  const expired = attention.length - urgent

  return (
    <section className="rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 p-5 text-white shadow-lg">
      <h2 className="text-sm font-semibold text-sky-100">이번 달 리포트</h2>
      {total === 0 ? (
        <p className="mt-2 text-lg font-semibold">아직 먹거나 버린 기록이 없어요.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-sky-100">
            소비율 {consumedRate}% · 버린 금액 {wasted.toLocaleString()}원
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight">
            {wasted > 0 ? `${wasted.toLocaleString()}원 버렸어요` : '하나도 안 버렸어요 🎉'}
          </p>
          <div
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/25"
            role="img"
            aria-label={`처리한 ${total}개 중 ${consumedRate}% 먹음`}
          >
            <div
              className="h-full rounded-full bg-emerald-300"
              style={{ width: `${consumedRate}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-sky-100">
            처리한 {total}개 중 {consumedRate}%를 먹었어요
          </p>
        </>
      )}
      {(urgent > 0 || expired > 0) && (
        <div className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm">
          <p>
            {urgent > 0 && (
              <>
                ⏰ 3일 안에 먹어야 할 식재료 <b>{urgent}개</b>
              </>
            )}
            {urgent > 0 && expired > 0 && ' · '}
            {expired > 0 && (
              <>
                🪰 기한 지난 식재료 <b>{expired}개</b>
              </>
            )}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {attention.map((food) => (
              <button
                key={food.data.id}
                type="button"
                onClick={() => onPick(food)}
                aria-label={`${food.data.name} ${dDay(food.daysLeft)} · 냉장고에서 보기`}
                className="flex items-center gap-1 rounded-full bg-white py-1 pr-2.5 pl-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-sky-50 active:scale-95"
              >
                <img
                  src={`/food/${foodIcon.resolve(food.data)}.png`}
                  alt=""
                  width={20}
                  height={20}
                  className={food.stateKey === 'expired' ? 'grayscale' : ''}
                />
                <span className="max-w-24 truncate">{food.data.name}</span>
                <span
                  className={`rounded-full px-1.5 ${
                    food.stateKey === 'expired'
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {dDay(food.daysLeft)}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-sky-100">누르면 냉장고에서 바로 보여드려요.</p>
        </div>
      )}
    </section>
  )
}

export default ReportPanel
