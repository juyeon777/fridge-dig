import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { foodIcon } from './foodIcon'
import type { Category } from './item'

const icon = (name: string, category: Category = 'etc') => foodIcon.resolve({ name, category })

describe('Chain of Responsibility: 이름으로 아이콘 찾기', () => {
  it('한 글자 이름은 정확히 같을 때만 처리한다', () => {
    expect(icon('배', 'fruit')).toBe('pear')
    expect(icon('배추', 'vegetable')).toBe('leafy_green')
  })

  it('낱말이 포함되면 찾고, 띄어쓰기는 무시한다', () => {
    expect(icon('국산 감자', 'vegetable')).toBe('potato')
    expect(icon('대패 삼겹살', 'meat')).toBe('cut_of_meat')
  })

  it('여러 낱말이 맞으면 가장 긴 낱말을 고른다', () => {
    expect(icon('고추장')).toBe('jar')
    expect(icon('청양고추', 'vegetable')).toBe('hot_pepper')
    expect(icon('양파', 'vegetable')).toBe('onion')
    expect(icon('파인애플', 'fruit')).toBe('pineapple')
  })

  it('모르는 이름은 분류의 기본 아이콘으로 넘어간다', () => {
    expect(icon('두부', 'etc')).toBe('jar')
    expect(icon('알 수 없는 생선', 'seafood')).toBe('fish')
    expect(icon('정체불명', 'meat')).toBe('cut_of_meat')
  })

  it('찾은 아이콘 파일이 모두 존재한다', async () => {
    const { readFileSync } = await import('node:fs')
    const source = readFileSync('src/domain/foodIcon.ts', 'utf8')
    const names = new Set([...source.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]))
    for (const name of names) expect(existsSync(`public/food/${name}.png`), name).toBe(true)
  })
})
