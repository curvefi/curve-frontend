import { createGenerators } from '@ui/lib/generators'
import { createSeededRandom, getTestSeed } from './seed'

export { MAX_USD_VALUE } from '@ui/lib/generators'

let seededRandom: (() => number) | undefined
const random = () => (seededRandom ??= createSeededRandom(getTestSeed()))()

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
} = createGenerators(random)
