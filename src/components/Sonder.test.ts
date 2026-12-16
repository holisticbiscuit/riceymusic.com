import { describe, expect, it } from 'vitest'
import { ORDER, SONDER, SONDER_SMALL, unturned } from './Sonder'

describe('Sonder geometry', () => {
  it('turned centre matches the master file diamond', () => expect(SONDER.diamond / Math.SQRT2).toBeCloseTo(13.258, 2))
  it('turned centre matches the small file diamond', () => expect(SONDER_SMALL.diamond / Math.SQRT2).toBeCloseTo(21.457, 2))
  it('grid is symmetric about 50', () => {
    for (const c of [SONDER, SONDER_SMALL]) expect(c.at[2] + c.size).toBeCloseTo(100 - c.at[0], 3)
  })
  it('unturned centre is the size of a square', () => expect(unturned(SONDER)).toBe('rotate(0deg) scale(0.8)'))
  it('ORDER lights every square once', () => expect([...ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]))
})
