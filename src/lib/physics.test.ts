import { describe, expect, it } from 'vitest'
import { project, rubber, springEasing } from './physics'

const samples = (s: string) => s.slice('linear('.length, -1).split(', ').map(Number)

describe('rubber', () => {
  it('is zero at the edge', () => expect(rubber(0, 400)).toBe(0))
  it('is monotonic and stays below d', () => {
    let prev = 0
    for (const x of [1, 10, 100, 1000, 10000]) {
      const r = rubber(x, 400)
      expect(r).toBeGreaterThan(prev)
      expect(r).toBeLessThan(400)
      prev = r
    }
  })
  it('is odd', () => expect(rubber(-50, 400)).toBe(-rubber(50, 400)))
})

describe('project', () => {
  it('lands about 499 px out at 1 px/ms', () => expect(project(0, 1)).toBeCloseTo(499, 0))
})

describe('springEasing', () => {
  it('runs from 0 to 1', () => {
    const e = springEasing(0.5, 0)
    expect(e.startsWith('linear(0,')).toBe(true)
    expect(e.endsWith('1)')).toBe(true)
  })
  it('overshoots with bounce, never without', () => {
    expect(Math.max(...samples(springEasing(0.5, 0.3)))).toBeGreaterThan(1)
    expect(Math.max(...samples(springEasing(0.5, 0)))).toBeLessThanOrEqual(1)
  })
})
