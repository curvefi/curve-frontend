import { useDepositMutation } from '@/dex/features/deposit/deposit.mutation'
import type { DepositMutation } from '@/dex/features/deposit/types'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import { hasWrapped } from '@/dex/pool.utils'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import { useSeedAmounts } from '@/dex/queries/deposit/deposit-seed-amounts.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import { usePool } from '@/dex/queries/pool.query'
import type { IStatsParameters } from '@curvefi/api/lib/pools/subClasses/statsPool'
import type { Address } from '@primitives/address.utils'
import { completeArray } from '@primitives/array.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries, maybes } from '@primitives/objects.utils'
import {
  createPoolInitialPriceField,
  createPoolTokenDecimalsField,
  getCreatePoolDecimals,
  getCreatePoolInitialPriceIndices,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs } from '@ui/features/create-pool/types'
import { useFormSync } from '@ui/features/forms'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { getPoolAmounts, poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { combineQueryState } from '@ui/features/queries/combine'
import type { Query } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { decimal, decimalDiv, decimalEqual } from '@ui/lib/decimal'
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

/**
 * The SDK needs a deployed pool, so preview amounts locally for review and balance checks.
 * After deployment, keep the reviewed amounts until the SDK quote arrives.
 * If the quote differs, the user must confirm the new amounts manually.
 */
const getSeedAmounts = ({
  tokenCount,
  poolAddress,
  seed: { data: seed },
  values,
  base: { data: base },
}: {
  tokenCount: number
  poolAddress: Address | undefined
  seed: Query<Decimal[]>
  values: CreatePoolInputs
  base: Query<IStatsParameters>
}) =>
  fromEntries(
    seed || !poolAddress
      ? getCreatePoolInitialPriceIndices(tokenCount).map(
          index =>
            [
              poolAmountField(index),
              seed?.[index] ?? previewAmount(values, index, decimal(base?.virtualPrice)),
            ] as const,
        )
      : [],
  )

export function useInitialLiquidity({
  poolAddress,
  enabled,
  inputs,
}: {
  poolAddress: Address | undefined
  enabled: boolean
  inputs: FormValues<CreatePoolInputs, CreatePoolContext>
}) {
  const { values } = inputs
  const { chainId } = inputs.params
  const { tokenCount, addLiquidity, poolType, basePool_1 } = values
  const { data: pool } = usePool({ chainId, poolAddress }, enabled)

  const slippage = useUserProfileStore(state => poolType && state.maxSlippage[slippageTypes[poolType]])
  const decimals = completeArray(getCreatePoolDecimals(values, tokenCount))
  const amounts = getPoolAmounts(inputs.params, tokenCount)
  const isWrapped = hasWrapped(pool) ?? !!basePool_1

  const params = { chainId, poolAddress, amounts, decimals, isWrapped, slippage }
  const deposit = useDepositMutation({ chainId, poolAddress: poolAddress!, tokenCount })
  const isSeed = usePoolIsSeed({ chainId, poolAddress }, enabled && !deposit.isSuccess)
  const base = usePoolParameters(
    { chainId, poolAddress: basePool_1?.address },
    addLiquidity && isWrapped && !poolAddress,
  )
  const seed = useSeedAmounts(params, isSeed.data === true)
  const expectedLp = useDepositExpectedLp(params, isSeed.data === true && !!seed.data)
  const { isLoading, error } = combineQueryState(base, isSeed, seed, expectedLp)

  useFormSync(inputs, getSeedAmounts({ tokenCount, poolAddress, seed, values, base }), addLiquidity)

  const ready =
    isSeed.data &&
    !!decimals &&
    !!expectedLp.data &&
    +expectedLp.data > 0 &&
    seed.data?.every((amount, index) => decimalEqual(amount, amounts[index]))

  const onSubmit = () => deposit.mutate({ amounts, decimals, isWrapped, slippage } as DepositMutation)

  return { ...deposit, amounts, onSubmit, expectedLp, ready, isLoading, error: deposit.error ?? error }
}
