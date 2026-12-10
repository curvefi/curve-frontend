import type { Coordinate } from 'lightweight-charts'
import { describe, expect, it } from 'vitest'
import { layoutPriceProfile, type PriceProfileBar } from './priceProfileSeries'

const pane = { width: 1000, height: 100 }
const toY = (price: number) => (100 - price) as Coordinate
const bar = (low: number, high: number, total: number, options?: Partial<PriceProfileBar>): PriceProfileBar => ({
  id: `${low}`,
  low,
  high,
  layers: [{ start: 0, end: total, color: 'market' }],
  ...options,
})

describe('layoutPriceProfile', () => {
  it('grows bars from the right edge, relative to the widest', () => {
    const [widest, half] = layoutPriceProfile([bar(0, 10, 4), bar(10, 20, 2)], pane, toY)
    expect(widest.layers).toEqual([{ x: 800, y: 91, width: 200, height: 8, color: 'market' }])
    expect(half.layers).toEqual([{ x: 900, y: 81, width: 100, height: 8, color: 'market' }])
  })

  it('scales to the visible bars only', () => {
    const [visible, ...rest] = layoutPriceProfile([bar(0, 10, 1), bar(200, 210, 100)], pane, toY)
    expect(rest).toEqual([])
    expect(visible.layers[0].width).toBe(200)
  })

  it('paints layers from where they start and skips empty ones', () => {
    const layers = [
      { start: 0, end: 4, color: 'market' },
      { start: 0, end: 1, color: 'collateral' },
      { start: 1, end: 1, color: 'borrowed' },
      { start: 1, end: 2, color: 'other' },
    ]
    const [{ layers: rects }] = layoutPriceProfile([bar(0, 10, 4, { layers })], pane, toY)
    expect(rects.map(({ x, width, color }) => [x, width, color])).toEqual([
      [800, 200, 'market'],
      [950, 50, 'collateral'],
      [900, 50, 'other'],
    ])
  })

  it('keeps tiny bars visible and outlines the whole bar', () => {
    const [, tiny] = layoutPriceProfile([bar(0, 10, 1000), bar(10, 11, 0.1, { outlineColor: 'red' })], pane, toY)
    expect(tiny.outline).toEqual({ x: 997, y: 89, width: 3, height: 3, color: 'red' })
  })

  it('leaves out bars without a value', () => {
    expect(layoutPriceProfile([bar(0, 10, 0)], pane, toY)).toEqual([])
  })
})
