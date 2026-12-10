import { BigNumber } from 'bignumber.js'
import type { Address, Hex } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { range, recordValues } from '@primitives/objects.utils'
import { decimal } from './decimal'
import { TIME_FRAMES } from './time'

export const MAX_USD_VALUE = 400_000_000

/** One giant factory function because that's easier than adding an optional randomization function to each one and having to use it. */
export const createGenerators = (random: () => number = Math.random) => {
  const oneFloat = (minOrMax = 1, maxExclusive?: number): number =>
    maxExclusive == null ? random() * minOrMax : minOrMax + random() * (maxExclusive - minOrMax)

  const oneDecimal = (minOrMax = 1, maxExclusive?: number, maxDecimals = 6): Decimal =>
    decimal(
      new BigNumber(oneFloat(minOrMax, maxExclusive)).decimalPlaces(maxDecimals, BigNumber.ROUND_DOWN).toString(),
    )!

  const oneInt = (minOrMax = 100, maxExclusive?: number): number => Math.floor(oneFloat(minOrMax, maxExclusive))

  const oneOf = <T>(...options: T[]) => options[oneInt(0, options.length)]
  const oneBool = () => oneOf(true, false)
  const oneValueOf = <K extends PropertyKey, T>(obj: Record<K, T>) => oneOf(...recordValues(obj))

  const oneHex = (chunks: number, digitsPerChunk: number): Hex =>
    `0x${range(chunks)
      .map(() =>
        oneInt(0, 16 ** digitsPerChunk)
          .toString(16)
          .padStart(digitsPerChunk, '0'),
      )
      .join('')}`

  const oneAddress = (): Address => oneHex(4, 10)
  const oneTx = (): Hex => oneHex(8, 8)

  const onePrice = (max = MAX_USD_VALUE) => oneFloat(max)

  const shuffle = <T>(...options: T[]): T[] => {
    const result = [...options]
    for (let i = result.length - 1; i > 0; i--) {
      const j = oneInt(i + 1)
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }

  const oneDate = ({
    minDate = new Date(Date.now() - TIME_FRAMES.YEAR_MS), // 1 year ago
    maxDate = new Date(Date.now()),
  }: { minDate?: Date; maxDate?: Date } = {}): Date => new Date(oneFloat(minDate.getTime(), maxDate.getTime()))

  return { oneFloat, oneDecimal, oneInt, oneOf, oneBool, oneValueOf, oneAddress, oneTx, onePrice, shuffle, oneDate }
}

export const {
  oneFloat,
  oneDecimal,
  oneInt,
  oneOf,
  oneBool,
  oneValueOf,
  oneAddress,
  oneTx,
  onePrice,
  shuffle,
  oneDate,
} = createGenerators()
