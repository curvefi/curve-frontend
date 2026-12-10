import { BigNumber } from 'bignumber.js'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { range, recordValues } from '@primitives/objects.utils'
import { decimal } from './decimal'
import { TIME_FRAMES } from './time'

export const MAX_USD_VALUE = 400_000_000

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

  const oneAddress = (): Address =>
    `0x${range(4) // create separate ints otherwise they aren't large enough
      .map(() =>
        oneInt(0, 16 ** 10)
          .toString(16)
          .padStart(10, '0'),
      )
      .join('')}`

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

  return { oneFloat, oneDecimal, oneInt, oneOf, oneBool, oneValueOf, oneAddress, onePrice, shuffle, oneDate }
}

export const { oneFloat, oneDecimal, oneInt, oneOf, oneBool, oneValueOf, oneAddress, onePrice, shuffle, oneDate } =
  createGenerators()
