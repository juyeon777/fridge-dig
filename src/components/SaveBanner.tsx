import type { PantryFacade } from '../application/PantryFacade'
import { usePantryStore } from './usePantry'

function SaveBanner({ pantry }: { pantry: PantryFacade }) {
  const { hasUnsaved } = usePantryStore(pantry)
  if (!hasUnsaved) return null
  return (
    <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
      아직 서버에 저장되지 않은 변경이 있어요. 저장 중…
    </p>
  )
}

export default SaveBanner
