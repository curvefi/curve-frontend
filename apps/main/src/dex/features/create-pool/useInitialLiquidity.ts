import { useDepositMutation } from '@/dex/features/deposit/deposit.mutation'
import type { DepositMutation } from '@/dex/features/deposit/types'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import { getCoinField, hasWrapped } from '@/dex/pool.utils'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { usePool } from '@/dex/queries/pool.query'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries, maybes } from '@primitives/objects.utils'
import {
  createPoolInitialPriceField,
  createPoolTokenDecimalsField,
  getCreatePoolInitialPriceIndices,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs } from '@ui/features/create-pool/types'
import { useFormSync } from '@ui/features/forms'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { getPoolAmounts, poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { decimal, decimalDiv } from '@ui/lib/decimal'
import type { useCreatePoolMutation } from './create-pool.mutation'
import type { CreatePoolContext } from './types'

const slippageTypes = { stableswap: 'stable', cryptoswap: 'crypto', fxswap: 'crypto' } as const

/**
 * Preview seed amounts before the SDK has a deployed pool to quote.
 * Prices are in token 0 units. Divide its amount by each price and round to the token's precision.
 * Plain stable pools seed equal amounts. Metapools use the base LP virtual price.
 */
function previewAmount(values: CreatePoolInputs, index: number, virtualPrice: Decimal | undefined) {
  const { poolType, amount_0, basePool_1 } = values
  const initialPrice = values[createPoolInitialPriceField(index)]
  const prices = { stableswap: basePool_1 ? virtualPrice : '1', cryptoswap: initialPrice, fxswap: initialPrice }
  const price = poolType && prices[poolType]
  return maybes([amount_0, price, values[createPoolTokenDecimalsField(index)]], (amount, price, precision) =>
    Number(price) ? decimalDiv(amount, price, precision) : undefined,
  )
}

export function useInitialLiquidity({
  deployment,
  inputs,
}: {
  deployment: ReturnType<typeof useCreatePoolMutation>
  inputs: FormValues<CreatePoolInputs, CreatePoolContext>
}) {
  const { values } = inputs
  const { chainId } = inputs.params
  const { tokenCount, addLiquidity, poolType, basePool_1 } = values
  const { poolAddress, isPending, isSuccess } = deployment
  const preview = addLiquidity && !isPending && !isSuccess
  const enabled = addLiquidity && isSuccess
  const pool = usePool({ chainId, poolAddress }, enabled)

  const slippage = useUserProfileStore(state => poolType && state.maxSlippage[slippageTypes[poolType]])
  const amounts = getPoolAmounts(inputs.params, tokenCount)
  const isWrapped = hasWrapped(pool.data) ?? !!basePool_1
  const decimals = mapQuery(pool, data => data?.[`${getCoinField(isWrapped)}Decimals`])

  const params = { chainId, poolAddress, amounts, decimals: decimals.data, isWrapped, slippage }
  const deposit = useDepositMutation({ chainId, poolAddress: poolAddress!, tokenCount })
  const isSeed = usePoolIsSeed({ chainId, poolAddress }, enabled && !deposit.isSuccess)
  const base = usePoolParameters({ chainId, poolAddress: basePool_1?.address }, preview && isWrapped)
  const expectedLp = useDepositExpectedLp(params, isSeed.data === true)

  const virtualPrice = decimal(base.data?.virtualPrice)
  useFormSync(
    inputs,
    fromEntries(
      getCreatePoolInitialPriceIndices(tokenCount).map(
        index => [poolAmountField(index), previewAmount(values, index, virtualPrice)] as const,
      ),
    ),
    preview,
  )

  const onSubmit = () =>
    deposit.mutate({ amounts, decimals: decimals.data, isWrapped, slippage, stake: false } as DepositMutation)

  return {
    ...deposit,
    onSubmit,
    decimals,
    expectedLp,
    isSeed,
    isLoading: base.isLoading,
    error: deposit.error ?? base.error,
  }
}
