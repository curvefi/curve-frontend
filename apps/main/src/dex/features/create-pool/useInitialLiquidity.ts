import { useDepositMutation } from '@/dex/features/deposit/deposit.mutation'
import type { DepositMutation } from '@/dex/features/deposit/types'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import { getCoinField, hasWrapped } from '@/dex/pool.utils'
import { useSeedRates } from '@/dex/queries/create-pool/seed-rates.query'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import { usePool } from '@/dex/queries/pool.query'
import type { Decimal } from '@primitives/decimal.utils'
import { DEFAULT_DECIMALS, fromEntries, maybes, recordEntries } from '@primitives/objects.utils'
import { ASSET_TYPES, POOL_TYPES } from '@ui/features/create-pool/constants'
import {
  createPoolTokenDecimalsField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolInitialPrices,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolAsset, CreatePoolInputs } from '@ui/features/create-pool/types'
import { useFormSync } from '@ui/features/forms'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { getPoolAmounts, poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { decimalDiv, decimalMultiply, fromWei } from '@ui/lib/decimal'
import type { useCreatePoolMutation } from './create-pool.mutation'
import type { CreatePoolContext } from './types'

const slippageTypes = { stableswap: 'stable', cryptoswap: 'crypto', fxswap: 'crypto' } as const

/** Balance the read-only amounts in pool units, rounding each to its token precision. */
const getSeedAmounts = (values: CreatePoolInputs, rates: (Decimal | undefined)[] | undefined) =>
  fromEntries(
    getCreatePoolInitialPriceIndices(values.tokenCount).map(index => [
      poolAmountField(index),
      maybes(
        [values.amount_0, rates?.[0], rates?.[index], values[createPoolTokenDecimalsField(index)]],
        (amount, first, rate, precision) =>
          Number(rate) ? decimalDiv(decimalMultiply(amount, first), rate, precision) : undefined,
      ),
    ]),
  )

export function useInitialLiquidity({
  deployment,
  inputs,
  assets,
}: {
  assets: (CreatePoolAsset | undefined)[]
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

  // Before deployment, crypto prices use coin 0 as their unit. Stable pools use each coin's conversion rate.
  const previewRates: (Decimal | undefined)[] =
    poolType && POOL_TYPES[poolType].requiresInitialPrices
      ? ['1', ...getCreatePoolInitialPrices(values, tokenCount)]
      : assets.map(asset => asset?.rate.data)

  // A vault, oracle or base LP rate can change while the deployment transaction confirms.
  const variableRates = assets.some(asset => asset && (!asset.type.data || ASSET_TYPES[asset.type.data].variableRate))
  const refreshSeed = isSeed.data === true && variableRates && !deposit.isPending && !deposit.isSuccess
  const seed = useSeedRates({ chainId, poolAddress }, refreshSeed)

  // stored_rates includes the multiplier that scales each coin to 18 decimals.
  const storedRates = maybes([seed.data, decimals.data], (raw, precision) =>
    raw.map((rate, i) => fromWei(rate, DEFAULT_DECIMALS + (DEFAULT_DECIMALS - precision[i]))),
  )

  // Validation and the automatic deposit must use the same amounts shown in the disabled fields.
  const updates = getSeedAmounts(values, refreshSeed ? storedRates : previewRates)
  const hasStoredRates = !!storedRates && !seed.error
  useFormSync(inputs, updates, preview || (refreshSeed && hasStoredRates))

  const seedReady =
    !refreshSeed ||
    (hasStoredRates && recordEntries(updates).every(([field, amount]) => inputs.params[field] === amount))
  const expectedLp = useDepositExpectedLp(params, isSeed.data === true && seedReady)

  const onSubmit = () => deposit.mutate({ amounts, decimals: decimals.data, isWrapped, slippage } as DepositMutation)

  return {
    ...deposit,
    onSubmit,
    decimals,
    expectedLp,
    isSeed,
    seedReady,
    isLoading: seed.isLoading,
    error: deposit.error ?? seed.error,
  }
}
