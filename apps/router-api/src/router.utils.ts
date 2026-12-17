import { BigNumber } from 'bignumber.js'
import { formatUnits, parseUnits } from 'viem'
import type { Decimal } from '@primitives/decimal.utils'

export const ROUTE_TIMEOUT = 30_000 // 30 seconds
export const CURVE_REFRESH_INTERVAL = 60_000
export const SANCTIONS_REFRESH_INTERVAL = 5 * 60_000 // 5 minutes

/**
 * Returns the maximum Decimal value from an array of Decimals, without losing precision.
 */
export const decimalMax = (...data: Decimal[]): Decimal | undefined =>
  data.reduce<Decimal | undefined>(
    (max, value) => (max == null ? value : new BigNumber(value).isGreaterThan(max) ? value : max),
    undefined,
  )

export const toWei = (n: string, decimals: number) => parseUnits(n, decimals).toString() as Decimal
export const fromWei = (n: string, decimals: number) => formatUnits(BigInt(n), decimals) as Decimal
export const decimalCompare = (a: Decimal, b: Decimal) => BigNumber(a).comparedTo(b) ?? 0

/** Error that Fastify replies with using its `statusCode` instead of a 500. */
export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message)
  }
}
