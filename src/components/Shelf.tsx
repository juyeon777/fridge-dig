import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  name: string
  count: number
  children: ReactNode
}

const arrowClass =
  'absolute top-1/2 z-[5] grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white text-lg font-bold text-slate-600 shadow-md ring-1 ring-black/10 transition hover:bg-slate-50'

/** 한 칸의 식재료를 가로 한 줄로 놓고, 넘치면 좌우로 넘겨 보게 합니다. */
function Shelf({ name, count, children }: Props) {
  const ref = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ left: false, right: false })

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    setEdge({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    })
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [update, count])

  const move = (direction: 1 | -1) => {
    const el = ref.current
    el?.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <ul
        ref={ref}
        onScroll={update}
        className="flex gap-2 overflow-x-auto scroll-smooth px-0.5 pt-2 pb-2 [scrollbar-width:thin]"
      >
        {children}
      </ul>
      {edge.left && (
        <button
          type="button"
          aria-label={`${name} 앞쪽 보기`}
          className={`${arrowClass} -left-2`}
          onClick={() => move(-1)}
        >
          ‹
        </button>
      )}
      {edge.right && (
        <button
          type="button"
          aria-label={`${name} 뒤쪽 보기`}
          className={`${arrowClass} -right-2`}
          onClick={() => move(1)}
        >
          ›
        </button>
      )}
    </div>
  )
}

export default Shelf
