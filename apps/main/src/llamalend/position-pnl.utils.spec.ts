import { describe, expect, it } from 'vitest'
import type { UserCollateralEvent, UserCollateralEvents } from '@curvefi/prices-api/lending'
import { fromDate } from '@curvefi/prices-api/timestamp'
import { maybe } from '@primitives/objects.utils'
import { getPositionPnlAndRoi, toPositionCapital } from './position-pnl.utils'

const USER = '0x00000000000000000000000000000000000000aa'
const LIQUIDATOR = '0x00000000000000000000000000000000000000bb'

type ZapEvent = NonNullable<UserCollateralEvent['leverage']>
type Liquidation = NonNullable<UserCollateralEvent['liquidation']>
type UsdPrice = NonNullable<UserCollateralEvents['currentBorrowedPrice']>

const event = ({
  collateralChange = 0,
  loanChange = 0,
  price,
  leverage,
  liquidation,
  isPositionClosed = false,
}: Partial<Pick<UserCollateralEvent, 'collateralChange' | 'loanChange' | 'isPositionClosed'>> & {
  price: number | null
  leverage?: Partial<ZapEvent> & Pick<ZapEvent, 'eventType'>
  liquidation?: Partial<Liquidation> & Pick<Liquidation, 'liquidator'>
}): UserCollateralEvent => ({
  type: liquidation ? 'Liquidate' : loanChange < 0 ? 'Repay' : 'Borrow',
  user: USER,
  collateralChange,
  collateralChangeUsd: undefined,
  loanChange,
  loanChangeUsd: undefined,
  n1: 0,
  n2: 0,
  // The PNL must ignore the oracle price
  oraclePrice: 1,
  collateralPriceUsd: price,
  borrowedPriceUsd: 1,
  isPositionClosed,
  timestamp: fromDate(new Date(0)),
  txHash: '0x0',
  leverage: leverage && {
    user: USER,
    userCollateral: 0,
    userBorrowed: 0,
    userCollateralFromBorrowed: null,
    debt: null,
    leverageCollateral: null,
    stateCollateralUsed: null,
    borrowedFromStateCollateral: null,
    userCollateralUsed: null,
    borrowedFromUserCollateral: null,
    ...leverage,
  },
  liquidation: liquidation && {
    user: USER,
    collateralReceived: 0,
    stablecoinReceived: 0,
    collateralReceivedUsd: 0,
    stablecoinReceivedUsd: 0,
    debt: 0,
    debtUsd: 0,
    ...liquidation,
  },
})

const usdPrice = (usdPrice: number): UsdPrice => ({ address: USER, usdPrice, lastUpdated: fromDate(new Date(0)) })

/** Capital of the events, with the collateral at the market `price` now, null for a missing price */
const capitalAt = (events: UserCollateralEvent[], price: number | null = 2000) =>
  toPositionCapital({
    events,
    currentCollateralPrice: maybe(price, usdPrice) ?? null,
    currentBorrowedPrice: usdPrice(1),
  })

/** PNL of a position holding `collateral` with `debt` and no borrowed tokens in the AMM, at the market `price` */
const pnlAt = (
  events: UserCollateralEvent[],
  { collateral, debt, price }: { collateral: number; debt: number; price: number },
) =>
  getPositionPnlAndRoi(
    { collateral: `${collateral}`, convertedBorrowed: '0', debt: `${debt}` },
    capitalAt(events, price),
  )

const expectPnl = (
  pnl: ReturnType<typeof pnlAt>,
  expected: { pnl: number; roi: number | null; pnlC?: number; roiC?: number },
) => {
  expect(Number(pnl?.debt.pnl)).toBeCloseTo(expected.pnl, 0)
  if (expected.roi == null) expect(pnl?.debt.roi).toBeNull()
  else expect(Number(pnl?.debt.roi)).toBeCloseTo(expected.roi, 2)
  if (expected.pnlC != null) expect(Number(pnl?.collateral.pnl)).toBeCloseTo(expected.pnlC, 4)
  if (expected.roiC != null) expect(Number(pnl?.collateral.roi)).toBeCloseTo(expected.roiC, 2)
}

describe('unleveraged borrows', () => {
  const open = event({ collateralChange: 10, loanChange: 10_000, price: 2000 })

  it('gains when the price rises', () =>
    expectPnl(pnlAt([open], { collateral: 10, debt: 10_000, price: 2200 }), {
      pnl: 2000,
      roi: 10,
      pnlC: 0.4545,
      roiC: 4.545,
    }))

  it('follows a borrow, a repay, added and removed collateral', () =>
    expectPnl(
      pnlAt(
        [
          open,
          event({ loanChange: 5000, price: 2200 }),
          event({ loanChange: -6000, price: 2100 }),
          event({ collateralChange: 2, price: 1900 }),
          event({ collateralChange: -3, price: 2300 }),
        ],
        { collateral: 9, debt: 9000, price: 2300 },
      ),
      { pnl: 3800, roi: 22.49, pnlC: 0.5025, roiC: 5.58 },
    ))
})

describe('zap borrows with a swap cost', () => {
  const open = event({
    collateralChange: 19.9,
    loanChange: 20_000,
    price: 2000,
    leverage: { eventType: 'Deposit', userCollateral: 10 },
  })

  it('follows a zap borrow, a zap repay, added and removed collateral', () =>
    expectPnl(
      pnlAt(
        [
          open,
          event({ collateralChange: 4.5, loanChange: 10_000, price: 2200, leverage: { eventType: 'Deposit' } }),
          event({
            collateralChange: -3,
            loanChange: -6237,
            price: 2100,
            leverage: { eventType: 'Repay', borrowedFromStateCollateral: 6237 },
          }),
          event({ collateralChange: 2, price: 1900 }),
          event({ collateralChange: -3, price: 2300 }),
        ],
        { collateral: 20.4, debt: 23_763, price: 2300 },
      ),
      { pnl: 6257, roi: 37.02 },
    ))

  it('counts a zap repay paid from the wallet like an unleveraged repay, as own capital', () => {
    const unleveragedRepay = event({ loanChange: -5000, price: 2000 })
    const zapRepayEvent = event({
      loanChange: -5000,
      price: 2000,
      leverage: { eventType: 'Repay', userBorrowed: 5000 },
    })
    // invested 20,000 + 5,000, the negative wallet borrow does not reduce it
    expectPnl(pnlAt([open, zapRepayEvent], { collateral: 19.9, debt: 15_000, price: 2200 }), { pnl: 3780, roi: 15.12 })
    expect(capitalAt([open, zapRepayEvent])).toEqual(capitalAt([open, unleveragedRepay]))
  })
})

describe('liquidations', () => {
  const open = event({ collateralChange: 10, loanChange: 10_000, price: 2000 })

  it('ignores a partial liquidation by another account', () => {
    const liquidated = event({
      collateralChange: -1,
      loanChange: -1000,
      price: 1500,
      liquidation: { liquidator: LIQUIDATOR },
    })
    expect(capitalAt([open, liquidated])).toEqual(capitalAt([open]))
  })

  it('counts what closing the position took from the wallet', () => {
    const closed = event({
      price: 1500,
      liquidation: {
        liquidator: USER.toUpperCase().replace('0X', '0x') as typeof USER,
        debt: 10_000,
        stablecoinReceived: 500,
        collateralReceived: 2,
      },
    })
    // 10,000 debt − 500 convertedBorrowed − 2 × 1,500 collateral
    expect(Number(capitalAt([open, closed])?.debt.netInvested)).toBe(10_000 + 6500)
  })
})

describe('capital', () => {
  it('only counts events after the last closed position', () => {
    const closed = [
      event({ collateralChange: 5, loanChange: 1000, price: 1000 }),
      event({ collateralChange: -5, loanChange: -1000, price: null, isPositionClosed: true }),
    ]
    const open = event({ collateralChange: 10, loanChange: 10_000, price: 2000 })
    expect(capitalAt([...closed, open])).toEqual(capitalAt([open]))
  })

  it('is null without events in the open position', () => {
    expect(capitalAt([])).toBeNull()
    expect(capitalAt([event({ loanChange: -1000, price: 2000, isPositionClosed: true })])).toBeNull()
    expect(pnlAt([], { collateral: 10, debt: 10_000, price: 2000 })).toBeNull()
  })

  it('is null when a market price is missing or 0', () => {
    const open = event({ collateralChange: 10, loanChange: 10_000, price: 2000 })
    for (const price of [null, 0]) {
      expect(capitalAt([open], price)).toBeNull()
      expect(capitalAt([open, event({ collateralChange: 1, price })])).toBeNull()
      expect(capitalAt([open, { ...open, borrowedPriceUsd: price }])).toBeNull()
    }
  })

  it('prices the collateral in the borrowed token, not in USD', () =>
    expectPnl(
      getPositionPnlAndRoi(
        { collateral: '10', convertedBorrowed: '0', debt: '10000' },
        toPositionCapital({
          events: [{ ...event({ collateralChange: 10, loanChange: 10_000, price: 1980 }), borrowedPriceUsd: 0.99 }],
          currentCollateralPrice: usdPrice(2178),
          currentBorrowedPrice: usdPrice(0.99),
        }),
      ),
      { pnl: 2000, roi: 10, pnlC: 0.4545, roiC: 4.55 },
    ))
})

describe('ROI', () => {
  it('is null when own capital is not positive', () => {
    // removed more collateral value than deposited: N = 9,000 − 15,000, K = N + 1,000 = −5,000
    const events = [
      event({ collateralChange: 10, loanChange: 1000, price: 1000 }),
      event({ collateralChange: -5, price: 3000 }),
    ]
    expectPnl(pnlAt(events, { collateral: 5, debt: 1000, price: 3000 }), {
      pnl: 20_000,
      roi: null,
      pnlC: 0.6667,
      roiC: 13.33,
    })
  })
})
