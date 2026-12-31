import type { Decimal } from '@primitives/decimal.utils'
import { maybes, notFalsy, type Nullish } from '@primitives/objects.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { type AllowUndefined, type QueryOrValue, type QueryProp, toQuery } from '@ui/features/queries/util'
import { decimal } from '@ui/lib/decimal'
import {
  getPoolAmounts,
  getPoolMaxAmounts,
  poolAmountField,
  type PoolTokenComputed,
  type PoolTokenField,
  type PoolTokenValues,
} from '../pool-form.utils'
import type { PoolToken } from '../PoolTokenInput'
import { calculateMinimumReceived } from '../swap/swap.utils'

export type WithdrawMode = 'balanced' | 'unbalanced' | 'one-coin'

export const oneCoinWithdrawDefaultValues = { amount: decimal(undefined), isMax: false, withdrawOnly: false }

export type WithdrawMutation = {
  amounts: (Decimal | undefined)[]
  maxAmounts: (Decimal | undefined)[]
  mode: WithdrawMode
  tokenIndex: number | undefined
  decimals: number[]
  lpAmount: Decimal | undefined
  maxLpAmount: Decimal
  slippage: Decimal
  supply: Decimal
  seedLock: Decimal | undefined // stellar only, undefined in evm
}

type WithdrawQuoteFields = {
  isWrapped?: boolean
  decimals: (number | undefined)[] | undefined
  maxLpAmount: Decimal | undefined
  supply: Decimal | undefined
  seedLock: Decimal | undefined // stellar only, undefined in evm
  expectedLp: Decimal | undefined
  slippage: Decimal
}

type WithdrawValues = Pick<WithdrawQuoteFields, 'isWrapped' | 'slippage'> & { withdrawOnly: boolean }

export type OneCoinWithdrawValues = WithdrawValues & { amount: Decimal | undefined; isMax: boolean; tokenIndex: number }

export type OneCoinWithdrawComputed = Omit<WithdrawQuoteFields, 'isWrapped' | 'slippage'> & {
  quotedAmount: Decimal | undefined
  poolReserve: Decimal | undefined
}

export type OneCoinWithdrawFormValues = OneCoinWithdrawValues & AllowUndefined<OneCoinWithdrawComputed>

export type AdvancedWithdrawValues = WithdrawValues &
  PoolTokenValues & { lpAmount: Decimal | undefined; isBalanced: boolean }

export type AdvancedWithdrawComputed = Omit<WithdrawQuoteFields, 'isWrapped' | 'slippage'> & PoolTokenComputed

export type AdvancedWithdrawFormValues = AdvancedWithdrawValues & AdvancedWithdrawComputed

/** The resolved quote supplies the LP burn for both manual amounts and Max. */
export const getOneCoinWithdrawParams = <T extends OneCoinWithdrawFormValues>({
  tokenIndex,
  quotedAmount,
  poolReserve,
  ...values
}: T) => ({
  ...values,
  mode: 'one-coin' as const,
  tokenIndex,
  lpAmount: values.expectedLp,
  amounts: getPoolAmounts({ [poolAmountField(tokenIndex)]: quotedAmount }, values.decimals?.length),
  maxAmounts: getPoolAmounts({ [poolAmountField(tokenIndex)]: poolReserve }, values.decimals?.length),
})

export const getAdvancedWithdrawParams = <
  T extends Pick<AdvancedWithdrawFormValues, 'isBalanced' | 'decimals' | PoolTokenField>,
>(
  values: T,
) => ({
  ...values,
  mode: values.isBalanced ? ('balanced' as const) : ('unbalanced' as const),
  tokenIndex: undefined,
  amounts: getPoolAmounts(values, values.decimals?.length),
  maxAmounts: getPoolMaxAmounts(values, values.decimals?.length),
})

export const getWithdrawMinimumAmounts = (
  {
    mode,
    amounts,
    decimals,
    slippage,
    tokenIndex,
    isApproximate,
  }: Pick<WithdrawMutation, 'mode' | 'slippage'> & {
    amounts?: QueryOrValue<(Decimal | undefined)[]> | Nullish
    decimals?: QueryOrValue<(number | undefined)[]> | Nullish
    tokenIndex?: number | Nullish
    isApproximate: boolean
  },
  tokens: QueryProp<PoolToken>[] | undefined,
  expectedLp: QueryProp<Decimal>,
) =>
  tokens?.flatMap((token, index) =>
    notFalsy(
      (mode === 'balanced' || (mode === 'one-coin' && index === tokenIndex)) &&
        combineQueries([token, expectedLp, toQuery(amounts), toQuery(decimals)], ({ symbol }, _, amounts, decimals) =>
          maybes([amounts?.[index], decimals?.[index]], (amount, precision) => ({
            amount: calculateMinimumReceived(amount, slippage, precision),
            symbol,
            isApproximate,
          })),
        ),
    ),
  )
