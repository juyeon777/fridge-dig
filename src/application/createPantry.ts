import { FirestoreItemRepository } from '../data/FirestoreItemRepository'
import { db } from '../lib/firebase'
import { PantryFacade } from './PantryFacade'

export const createPantry = (uid: string) => new PantryFacade(new FirestoreItemRepository(db, uid))
