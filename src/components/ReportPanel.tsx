import type { PantryFacade } from '../application/PantryFacade'
import { usePantryStore } from './usePantry'

function ReportPanel({ pantry }: { pantry: PantryFacade }) {
  usePantryStore(pantry)
  const { total, consumedRate, wasted } = pantry.report()
  const urgent = pantry.activeFoods().filter((food) => food.stateKey === 'soon').length
  const expired = pantry.activeFoods().filter((food) => food.stateKey === 'expired').length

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
            <div className="h-full rounded-full bg-emerald-300" style={{ width: `${consumedRate}%` }} />
          </div>
          <p className="mt-1 text-xs text-sky-100">처리한 {total}개 중 {consumedRate}%를 먹었어요</p>
        </>
      )}
      {(urgent > 0 || expired > 0) && (
        <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm">
          {urgent > 0 && <>⏰ 3일 안에 먹어야 할 식재료 <b>{urgent}개</b></>}
          {urgent > 0 && expired > 0 && ' · '}
          {expired > 0 && <>🪰 기한 지난 식재료 <b>{expired}개</b></>}
        </p>
      )}
    </section>
  )
}

export default ReportPanel
