import { describe, expect, it } from 'vitest'
import { calculateRobustPriceRange, priceFormatter, priceMinMove } from './utils'

describe('calculateRobustPriceRange', () => {
  it('returns null when no prices are available', () => {
    expect(calculateRobustPriceRange([])).toBeNull()
  })

  it('does not let padding push non-negative prices below zero', () => {
    const range = calculateRobustPriceRange([0.01, 0.4], [], 0, 1, 0.1)
    expect(range?.minValue).toBe(0)
    expect(range?.maxValue).toBeCloseTo(0.439)
  })

  it('keeps percentile boundaries in range', () => {
    expect(calculateRobustPriceRange([1, 2], [], 1, 1, 0)).toEqual({ minValue: 2, maxValue: 2 })
  })
})

describe('priceFormatter', () => {
  it('formats floating-point zero drift as zero', () => {
    expect(priceFormatter(Number.EPSILON, 0.4)).toBe('0')
  })

  it('formats small asset prices when the visible scale needs that precision', () => {
    expect(priceFormatter(0.000012, 0.000001)).toBe('0.000012')
  })

  it('hides invalid and negative price ticks', () => {
    expect(priceFormatter(NaN, 1)).toBe('')
    expect(priceFormatter(Infinity, 1)).toBe('')
    expect(priceFormatter(-0.05, 1)).toBe('')
  })

  it('keeps zero visible and trims trailing decimal zeros', () => {
    expect(priceFormatter(0, 1)).toBe('0')
    expect(priceFormatter(1.2, 1)).toBe('1.2')
  })
})

describe('priceMinMove', () => {
  it.each([
    { name: 'a stable pair', maxPrice: 1.001, delta: 0.02, minMove: 0.0001 },
    { name: 'a very tight stable pair', maxPrice: 1.001, delta: 0.0005, minMove: 0.0001 },
    { name: 'a sub-unit asset', maxPrice: 0.000012, delta: 0.000001, minMove: 0.00000001 },
    { name: 'a wide range', maxPrice: 60_000, delta: 20_000, minMove: 0.01 },
    { name: 'a flat price', maxPrice: 1, delta: 0, minMove: 0.01 },
  ])('keeps labels possible and distinct for $name', ({ maxPrice, delta, minMove }) => {
    expect(priceMinMove(maxPrice, delta)).toBeCloseTo(minMove, 10)
  })

  it('never steps finer than the labels can show', () => {
    const [price, delta] = [1.001, 0.0005]
    expect(priceFormatter(price + priceMinMove(price, delta), delta)).not.toBe(priceFormatter(price, delta))
  })
})
