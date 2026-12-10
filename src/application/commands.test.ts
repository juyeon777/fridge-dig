import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InMemoryItemRepository } from '../data/InMemoryItemRepository'
import { FoodItem } from '../domain/foodState'
import { CommandHistory, ConsumeCommand, DiscardCommand, RemoveCommand } from './commands'

const NOW = new Date('2026-12-10T12:00:00+09:00')
let repository: InMemoryItemRepository
let history: CommandHistory

const find = (id: string) => {
  const item = repository.items.find((i) => i.id === id)
  return item && new FoodItem(item, NOW)
}
const milk = () => find('1')!

beforeEach(async () => {
  repository = new InMemoryItemRepository(() => NOW)
  history = new CommandHistory()
  await repository.add({
    name: '우유', category: 'dairy', storage: 'fridge', price: 3000,
    purchasedOn: '2026-12-01', expiresOn: '2026-12-20',
  })
})

describe('Command: 실행과 되돌리기', () => {
  it('폐기했다가 되돌린다', async () => {
    await history.execute(new DiscardCommand(repository, milk(), find))
    expect(milk().data.status).toBe('discarded')
    expect(history.lastLabel).toBe('우유 · 버렸어요')
    await history.undo()
    expect(milk().data).toMatchObject({ status: 'active', resolvedAt: null })
    expect(history.lastLabel).toBeNull()
  })

  it('최근에 한 것부터 차례로 되돌린다', async () => {
    await repository.add({ ...milk().data, name: '치즈' })
    await history.execute(new ConsumeCommand(repository, milk(), find))
    await history.execute(new RemoveCommand(repository, find('2')!))
    expect(repository.items).toHaveLength(1)
    await history.undo()
    expect(repository.items.at(-1)?.name).toBe('치즈')
    await history.undo()
    expect(milk().data.status).toBe('active')
  })

  it('실패한 명령은 되돌리기 목록에 남지 않는다', async () => {
    vi.spyOn(repository, 'changeStatus').mockRejectedValue(new Error('network'))
    await expect(history.execute(new ConsumeCommand(repository, milk(), find))).rejects.toThrow()
    expect(history.lastLabel).toBeNull()
  })

  it('되돌리기 저장에 실패하면 다시 시도할 수 있다', async () => {
    await history.execute(new ConsumeCommand(repository, milk(), find))
    const spy = vi.spyOn(repository, 'changeStatus').mockRejectedValueOnce(new Error('network'))
    await expect(history.undo()).rejects.toThrow()
    expect(history.lastLabel).not.toBeNull()
    spy.mockRestore()
    await history.undo()
    expect(milk().data.status).toBe('active')
  })

  it('다른 곳에서 이미 되돌렸다면 이유를 알리고 목록에서 뺀다', async () => {
    await history.execute(new ConsumeCommand(repository, milk(), find))
    await repository.changeStatus('1', 'active')
    await expect(history.undo()).rejects.toThrow('되돌릴 수 없습니다')
    expect(history.lastLabel).toBeNull()
  })
})
