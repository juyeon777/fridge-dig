/**
 * [Observer 패턴] 값이 바뀌면 구독한 모든 관찰자에게 알립니다.
 * - Subject: Subject (PantryFacade의 store, status)
 * - Observer: ReportPanel, ItemList, SaveBanner, StatusBar 등 화면과 tabTitleObserver
 */
export class Subject<T> {
  private value: T
  private readonly observers = new Set<() => void>()

  constructor(initial: T) {
    this.value = initial
  }

  // React의 useSyncExternalStore에 그대로 넘길 수 있도록 화살표 함수로 둡니다.
  readonly get = () => this.value

  readonly subscribe = (observer: () => void) => {
    this.observers.add(observer)
    return () => {
      this.observers.delete(observer)
    }
  }

  set(value: T) {
    this.value = value
    for (const observer of [...this.observers]) observer()
  }

  update(patch: Partial<T>) {
    this.set({ ...this.value, ...patch })
  }
}
