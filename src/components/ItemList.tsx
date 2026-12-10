import type { PantryFacade } from '../application/PantryFacade'
import type { FoodItem } from '../domain/foodState'
import ItemCard from './ItemCard'
import { usePantryStore } from './usePantry'

interface Props {
  pantry: PantryFacade
  onEdit: (food: FoodItem) => void
}

function ItemList({ pantry, onEdit }: Props) {
  usePantryStore(pantry)
  const foods = pantry.activeFoods()

  if (foods.length === 0)
    return (
      <p className="p-6 text-center text-slate-500">
        냉장고가 텅 비었어요. 첫 식재료를 넣어보세요.
      </p>
    )
  return (
    <ul className="flex flex-col gap-2">
      {foods.map((food) => (
        <ItemCard key={food.data.id} pantry={pantry} food={food} onEdit={() => onEdit(food)} />
      ))}
    </ul>
  )
}

export default ItemList
