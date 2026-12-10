import { describe, expect, it, vi } from 'vitest'
import { Subject } from './Subject'

describe('Observer: 구독과 알림', () => {
  it('값이 바뀌면 모든 관찰자에게 알린다', () => {
    const subject = new Subject({ count: 0 })
    const list = vi.fn()
    const report = vi.fn()
    subject.subscribe(list)
    subject.subscribe(report)
    subject.update({ count: 1 })
    expect(subject.get()).toEqual({ count: 1 })
    expect(list).toHaveBeenCalledOnce()
    expect(report).toHaveBeenCalledOnce()
  })

  it('구독을 해지하면 더 이상 알리지 않는다', () => {
    const subject = new Subject({ count: 0 })
    const observer = vi.fn()
    subject.subscribe(observer)()
    subject.update({ count: 1 })
    expect(observer).not.toHaveBeenCalled()
  })
})
