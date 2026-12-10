import { useSyncExternalStore } from 'react'
import type { PantryFacade } from '../application/PantryFacade'

/** 화면을 Subject의 관찰자로 등록합니다. 값이 바뀌면 다시 그려집니다. */
export const usePantryStore = (pantry: PantryFacade) =>
  useSyncExternalStore(pantry.store.subscribe, pantry.store.get)

export const usePantryStatus = (pantry: PantryFacade) =>
  useSyncExternalStore(pantry.status.subscribe, pantry.status.get)
