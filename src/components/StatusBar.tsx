import type { PantryFacade } from '../application/PantryFacade'
import { usePantryStatus } from './usePantry'

/** 안내 문구와, 화면 아래에 뜨는 되돌리기 알림 */
function StatusBar({ pantry }: { pantry: PantryFacade }) {
  const { busy, message, undoLabel } = usePantryStatus(pantry)
  return (
    <>
      {message && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">
          {message}
        </p>
      )}
      {undoLabel && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 lg:bottom-4 flex justify-center px-4">
          <div
            aria-live="polite"
            className="toast-in pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl bg-slate-900/95 px-4 py-3 text-sm text-white shadow-2xl"
          >
            <span className="min-w-0 truncate">{undoLabel}</span>
            <button
              disabled={busy}
              onClick={() => void pantry.undo()}
              className="shrink-0 rounded-lg bg-white/10 px-3 py-1 font-semibold text-sky-300 hover:bg-white/20 disabled:opacity-40"
            >
              되돌리기
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default StatusBar
