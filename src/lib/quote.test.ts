import { expect, it } from 'vitest'
import { gbp, quote } from './quote'

it('prices by the site rule', () => {
  expect(quote('stems', 1, 41)).toBe(490)
  expect(quote('mixmaster', 3, 1)).toBe(900)
  expect(quote('master', 12, 1)).toBe(960)
  expect(gbp(1250)).toBe('£1,250')
})
