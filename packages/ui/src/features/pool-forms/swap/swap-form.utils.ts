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

export type SwapComputed = {
  decimals: (number | undefined)[] | undefined
  maxAmount: Decimal | undefined
  maxOutput: Decimal | undefined
  expectedOutput: Decimal | undefined
}

export type SwapQuote = SwapComputed & (Pick<SwapValues, 'inputAmount'> | Pick<SwapValues, 'outputAmount'>)

export type SwapFormValues = SwapValues & SwapComputed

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
