import { useEffect, useState } from 'react'
import { createPantry } from '../application/createPantry'
import { tabTitleObserver } from '../application/tabTitleObserver'
import ItemForm from '../components/ItemForm'
import ItemList from '../components/ItemList'
import MobileNav, { type MobileTab } from '../components/MobileNav'
import ReportPanel from '../components/ReportPanel'
import SaveBanner from '../components/SaveBanner'
import StatusBar from '../components/StatusBar'
import { usePantryStore } from '../components/usePantry'
import type { FoodItem } from '../domain/foodState'

/** uid가 바뀌면 App에서 key로 새로 만들어지므로, 사용자마다 냉장고가 하나씩 생깁니다. */
function PantryPage({ uid }: { uid: string }) {
  const [pantry] = useState(() => createPantry(uid))
  const [editing, setEditing] = useState<FoodItem>()
  // 좁은 화면에서 지금 보여줄 화면. 넓은 화면에서는 모두 보입니다.
  const [tab, setTab] = useState<MobileTab>('fridge')
  const [focus, setFocus] = useState<{ id: string; seq: number }>()
  const shown = (key: MobileTab) => (tab === key ? '' : 'hidden lg:block')
  const { loading } = usePantryStore(pantry)

  useEffect(() => {
    const stopTitle = tabTitleObserver(pantry)
    const stop = pantry.start()
    return () => {
      stop()
      stopTitle()
    }
  }, [pantry])

  if (loading === 'error')
    return (
      <p role="alert" className="p-10 text-center text-rose-700">
        식재료를 불러오지 못했습니다. 새로고침해주세요.
      </p>
    )
  if (loading === 'loading')
    return (
      <p className="flex flex-col items-center gap-2 p-16 text-center text-slate-500">
        <img src="/food/ice.png" alt="" width={56} height={56} className="float" />
        냉장고를 여는 중…
      </p>
    )

  const changeTab = (next: MobileTab) => {
    setTab(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-4 p-4 pb-28 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:pb-24">
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:order-2">
          <SaveBanner pantry={pantry} />
          <div className={shown('report')}>
            <ReportPanel
              pantry={pantry}
              onPick={(food) => {
                setTab('fridge')
                setFocus((prev) => ({ id: food.data.id, seq: (prev?.seq ?? 0) + 1 }))
              }}
            />
          </div>
          <div className={shown('add')}>
            <ItemForm
              key={editing?.data.id ?? 'new'}
              pantry={pantry}
              editing={editing}
              onDone={() => {
                // 수정을 마치면 냉장고로 돌아가고, 새로 넣을 때는 이어서 넣도록 머뭅니다.
                if (editing) changeTab('fridge')
                setEditing(undefined)
              }}
            />
          </div>
          <StatusBar pantry={pantry} />
        </div>
        <div className={`min-w-0 lg:order-1 ${shown('fridge')}`}>
          <ItemList
            pantry={pantry}
            focus={focus}
            onEdit={(food) => {
              setEditing(food)
              changeTab('add')
            }}
          />
        </div>
      </main>
      <MobileNav pantry={pantry} tab={tab} onChange={changeTab} />
    </>
  )
}

export default PantryPage
