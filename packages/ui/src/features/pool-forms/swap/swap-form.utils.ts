import type { Decimal } from '@primitives/decimal.utils'

/** Defines which field is being edited and which is being calculated. */
export type SwapSide = 'pay' | 'receive'

export type SwapMutation = {
  fromIndex: number
  toIndex: number
  inputAmount: Decimal
  decimals: number[]
  maxAmount: Decimal
  expectedOutput: Decimal
  slippage: Decimal
}

export type SwapValues = {
  fromIndex: number
  toIndex: number
  inputAmount: Decimal | undefined
  outputAmount: Decimal | undefined
  slippage: Decimal
  isWrapped: boolean
  editedSide: SwapSide
}

export type SwapQuote = {
  decimals: (number | undefined)[] | undefined
  maxAmount: Decimal | undefined
  expectedOutput: Decimal | undefined
} & (
  | (Pick<SwapValues, 'outputAmount'> & { maxOutput?: never })
  | (Pick<SwapValues, 'inputAmount'> & { maxOutput: Decimal | undefined })
)

export type SwapFormValues = SwapValues & SwapQuote

export type SwapAmountField = 'inputAmount' | 'outputAmount'

export const SWAP_FIELDS = {
  pay: {
    amountField: 'inputAmount',
    maxField: 'maxAmount',
    calculatedField: 'outputAmount',
    amountIndexField: 'fromIndex',
    calculatedIndexField: 'toIndex',
  },
  receive: {
    amountField: 'outputAmount',
    maxField: 'maxOutput',
    calculatedField: 'inputAmount',
    amountIndexField: 'toIndex',
    calculatedIndexField: 'fromIndex',
  },
} as const

export const reverseSwap = ({
  fromIndex,
  toIndex,
  outputAmount,
}: Pick<SwapFormValues, 'fromIndex' | 'toIndex' | 'outputAmount'>) => ({
  fromIndex: toIndex,
  toIndex: fromIndex,
  inputAmount: outputAmount,
  outputAmount: undefined, // previous input is not the quote, leave it empty to avoid layout shifts
  editedSide: 'pay' as const,
})
