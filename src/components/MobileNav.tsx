import type { PantryFacade } from '../application/PantryFacade'
import { usePantryStore } from './usePantry'

export type MobileTab = 'fridge' | 'add' | 'report'

const TABS: { key: MobileTab; icon: string; label: string }[] = [
  { key: 'fridge', icon: '🧊', label: '냉장고' },
  { key: 'add', icon: '➕', label: '넣기' },
  { key: 'report', icon: '📊', label: '리포트' },
]

interface Props {
  pantry: PantryFacade
  tab: MobileTab
  onChange: (tab: MobileTab) => void
}

/** 좁은 화면에서만 보이는 아래 탭바 */
function MobileNav({ pantry, tab, onChange }: Props) {
  usePantryStore(pantry)
  const alerts = pantry
    .activeFoods()
    .filter((food) => food.stateKey === 'soon' || food.stateKey === 'expired').length

  return (
    <nav
      aria-label="화면 전환"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {TABS.map(({ key, icon, label }) => (
          <li key={key}>
            <button
              type="button"
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => onChange(key)}
              className={`relative flex w-full flex-col items-center gap-0.5 py-2 text-xs font-semibold transition ${
                tab === key ? 'text-sky-700' : 'text-slate-400'
              }`}
            >
              <span
                aria-hidden
                className={`grid h-8 w-12 place-items-center rounded-full text-lg transition ${
                  tab === key ? 'bg-sky-100' : ''
                }`}
              >
                {icon}
              </span>
              {label}
              {key === 'fridge' && alerts > 0 && (
                <span className="absolute top-1 left-1/2 ml-3 min-w-5 rounded-full bg-rose-600 px-1.5 text-[11px] leading-5 text-white">
                  <span className="sr-only">확인 필요 </span>
                  {alerts}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default MobileNav
