import { useEffect, useState } from 'react'
import type { PantryFacade } from '../application/PantryFacade'
import type { FoodItem } from '../domain/foodState'
import { foodIcon } from '../domain/foodIcon'
import type { Storage } from '../domain/item'
import ItemCard from './ItemCard'
import Shelf from './Shelf'
import { usePantryStore } from './usePantry'

const COMPARTMENTS: {
  storage: Storage
  name: string
  title: string
  hint: string
  className: string
}[] = [
  {
    storage: 'freezer',
    name: '냉동실',
    title: '❄️ 냉동실',
    hint: '오래 두고 먹을 것',
    className: 'bg-gradient-to-b from-sky-100 to-sky-50 ring-sky-200',
  },
  {
    storage: 'fridge',
    name: '냉장실',
    title: '🧊 냉장실',
    hint: '자주 꺼내 먹는 것',
    className: 'bg-gradient-to-b from-slate-50 to-white ring-slate-200',
  },
  {
    storage: 'room',
    name: '실온',
    title: '🧺 실온 보관',
    hint: '냉장고 옆 선반',
    className: 'bg-gradient-to-b from-amber-50 to-orange-50 ring-amber-200',
  },
]

interface Props {
  pantry: PantryFacade
  onEdit: (food: FoodItem) => void
  /** 보여줄 식재료. 같은 식재료를 다시 골라도 반응하도록 seq를 함께 받습니다. */
  focus?: { id: string; seq: number }
}

/** 보관 방식별 칸으로 나눈 냉장고 */
function ItemList({ pantry, onEdit, focus }: Props) {
  usePantryStore(pantry)
  // 문은 처음 한 번만 열립니다. 폰에서 탭을 오가도 다시 닫히지 않게 합니다.
  // 문이 열리는 도중 탭을 바꿔 애니메이션이 끊겨도, 시간이 지나면 문을 치웁니다.
  const [doorOpened, setDoorOpened] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setDoorOpened(true), 1200)
    return () => clearTimeout(timer)
  }, [])
  // 좁은 화면에서 펼친 칸. 넓은 화면에서는 늘 모두 펼쳐 둡니다.
  const [open, setOpen] = useState<ReadonlySet<Storage>>(new Set())
  const toggle = (storage: Storage) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(storage)) next.delete(storage)
      else next.add(storage)
      return next
    })
  const foods = pantry.activeFoods()

  // 리포트에서 고른 식재료: 그 칸을 펼치고, 카드로 스크롤한 뒤 잠깐 반짝입니다.
  const [flashId, setFlashId] = useState<string>()
  useEffect(() => {
    if (!focus) return
    const target = pantry.activeFoods().find((food) => food.data.id === focus.id)
    if (!target) return
    // 화면이 바뀐 뒤(탭 전환) 칸을 펼치고, 펼쳐진 다음 스크롤합니다.
    const expand = setTimeout(() => {
      setOpen((prev) => new Set(prev).add(target.data.storage))
      setFlashId(undefined)
    }, 0)
    const show = setTimeout(() => {
      setFlashId(focus.id)
      document
        .querySelector(`[data-item-id="${CSS.escape(focus.id)}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
    }, 80)
    const clear = setTimeout(() => setFlashId(undefined), 2000)
    return () => {
      clearTimeout(expand)
      clearTimeout(show)
      clearTimeout(clear)
    }
  }, [focus, pantry])

  return (
    <div
      role="region"
      aria-label="냉장고"
      className="relative rounded-[2rem] border-[10px] border-slate-200 bg-slate-100 p-3 shadow-xl [perspective:1200px] sm:p-4"
    >
      {/* 처음 열 때 문이 열리는 효과 (클릭을 막지 않음) */}
      {!doorOpened && (
        <div
          aria-hidden
          className="fridge-door pointer-events-none absolute inset-0 z-10 rounded-[1.4rem] bg-gradient-to-br from-slate-200 via-white to-slate-300 shadow-inner"
          onAnimationEnd={() => setDoorOpened(true)}
        >
          <div className="absolute top-1/2 right-5 h-24 w-2.5 -translate-y-1/2 rounded-full bg-slate-400/70" />
        </div>
      )}

      {foods.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-slate-500">
          <img src="/food/ice.png" alt="" width={72} height={72} className="float opacity-80" />
          <p className="font-semibold">냉장고가 텅 비었어요. 첫 식재료를 넣어보세요.</p>
          <p className="text-sm">이름을 입력하면 어울리는 아이콘과 소비기한을 알려드려요.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {COMPARTMENTS.map(({ storage, name, title, hint, className }) => {
            const items = foods.filter((food) => food.data.storage === storage)
            const alerts = items.filter(
              (food) => food.stateKey === 'soon' || food.stateKey === 'expired',
            ).length
            const isOpen = open.has(storage)
            return (
              <div key={storage} className={`rounded-2xl p-3 ring-1 ${className}`}>
                <h3 className="font-bold text-slate-700">
                  {/* 좁은 화면에서는 눌러서 칸을 펼치고 접습니다. */}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggle(storage)}
                    className="flex w-full items-center gap-2 text-left lg:pointer-events-none"
                  >
                    <span className="shrink-0">{title}</span>
                    <span className="hidden text-xs font-normal text-slate-400 lg:inline">
                      {hint} · {items.length}개
                    </span>
                    <span className="ml-auto flex min-w-0 items-center gap-1.5 lg:hidden">
                      {!isOpen && (
                        <span aria-hidden className="flex -space-x-1.5 overflow-hidden">
                          {items.slice(0, 4).map((food) => (
                            <img
                              key={food.data.id}
                              src={`/food/${foodIcon.resolve(food.data)}.png`}
                              alt=""
                              width={26}
                              height={26}
                              className="rounded-full bg-white/80 p-0.5 ring-1 ring-black/5"
                            />
                          ))}
                        </span>
                      )}
                      {alerts > 0 && (
                        <span className="rounded-full bg-rose-600 px-1.5 text-[11px] leading-5 text-white">
                          <span className="sr-only">확인 필요 </span>
                          {alerts}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-slate-500">{items.length}개</span>
                      <span
                        aria-hidden
                        className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      >
                        ▾
                      </span>
                    </span>
                  </button>
                </h3>
                <div className={isOpen ? 'mt-1' : 'hidden lg:mt-1 lg:block'}>
                  {items.length === 0 ? (
                    <p className="py-3 text-center text-sm text-slate-400">비어 있어요</p>
                  ) : (
                    <Shelf name={name} count={items.length}>
                      {items.map((food) => (
                        <ItemCard
                          key={food.data.id}
                          pantry={pantry}
                          food={food}
                          onEdit={() => onEdit(food)}
                          highlight={food.data.id === flashId}
                        />
                      ))}
                    </Shelf>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ItemList
