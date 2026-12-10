import type { PantryFacade } from '../application/PantryFacade'
import { usePantryStore } from './usePantry'

function ReportPanel({ pantry }: { pantry: PantryFacade }) {
  usePantryStore(pantry)
  const { total, consumedRate, wasted } = pantry.report()
  return (
    <section className="rounded-2xl bg-white p-4">
      <h2 className="font-bold">이번 달 리포트</h2>
      <p>
        {total === 0
          ? '아직 먹거나 버린 기록이 없어요.'
          : `소비율 ${consumedRate}% · 버린 금액 ${wasted.toLocaleString()}원`}
      </p>
    </section>
  )
}

export default ReportPanel
