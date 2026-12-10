import type { PantryFacade } from './PantryFacade'

/** 브라우저 탭 제목에 급한 식재료 개수를 표시하는 관찰자입니다. */
export function tabTitleObserver(pantry: PantryFacade) {
  const original = document.title
  const stop = pantry.store.subscribe(() => {
    const urgent = pantry.activeFoods().filter((food) => food.stateKey !== 'fresh').length
    document.title = urgent ? `(${urgent}) ${original}` : original
  })
  return () => {
    stop()
    document.title = original
  }
}
