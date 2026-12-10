import type { PantryFacade } from '../application/PantryFacade'
import { usePantryStatus } from './usePantry'

/** 안내 문구와 되돌리기 버튼 */
function StatusBar({ pantry }: { pantry: PantryFacade }) {
  const { busy, message, undoLabel } = usePantryStatus(pantry)
  return (
    <>
      {message && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {message}
        </p>
      )}
      {undoLabel && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-800 px-4 py-2 text-sm text-white">
          <span className="min-w-0 truncate">{undoLabel}</span>
          <button
            disabled={busy}
            onClick={() => void pantry.undo()}
            className="shrink-0 font-semibold text-sky-300 disabled:opacity-40"
          >
            되돌리기
          </button>
        </div>
      )}
    </>
  )
}

export default StatusBar
