import { foodIcon } from '../domain/foodIcon'
import type { StateKey } from '../domain/foodState'
import type { Category } from '../domain/item'

const STATE_EFFECT: Partial<Record<StateKey, string>> = {
  soon: 'icon-soon',
  expired: 'icon-expired',
}

interface Props {
  name: string
  category: Category
  state?: StateKey
  size?: number
  className?: string
}

/** 이름에 맞는 3D 아이콘과 신선도 효과 */
function FoodIcon({ name, category, state = 'fresh', size = 56, className = '' }: Props) {
  const icon = foodIcon.resolve({ name, category })
  return (
    <span className={`relative inline-block ${className}`} style={{ width: size, height: size }}>
      <img
        src={`/food/${icon}.png`}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className={`h-full w-full select-none drop-shadow-md ${STATE_EFFECT[state] ?? ''}`}
      />
      {state === 'expired' && (
        <img
          src="/food/fly.png"
          alt=""
          width={size / 2.4}
          height={size / 2.4}
          className="fly absolute -top-2 -right-2"
        />
      )}
    </span>
  )
}

export default FoodIcon
