import type { Decimal } from '@primitives/decimal.utils'
import type { AllowUndefined } from '@ui/features/queries/util'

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

export type SwapFormValues = AllowUndefined<
  Omit<SwapMutation, 'decimals'>,
  'inputAmount' | 'maxAmount' | 'expectedOutput'
> & {
  isWrapped: boolean
  editedSide: SwapSide
  decimals: (number | undefined)[] | undefined
  maxOutput: Decimal | undefined
  outputAmount: Decimal | undefined
}

export type SwapComputed = Pick<SwapFormValues, 'decimals' | 'maxAmount' | 'maxOutput' | 'expectedOutput'>
export type SwapValues = Omit<SwapFormValues, keyof SwapComputed>

export type SwapAmountField = 'inputAmount' | 'outputAmount'

export const SWAP_FIELDS = {
  pay: {
    amountField: 'inputAmount',
    calculatedField: 'outputAmount',
    amountIndexField: 'fromIndex',
    calculatedIndexField: 'toIndex',
  },
  receive: {
    amountField: 'outputAmount',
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
