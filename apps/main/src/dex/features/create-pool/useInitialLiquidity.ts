import { useDepositMutation } from '@/dex/features/deposit/deposit.mutation'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import { getCoinField, hasWrapped } from '@/dex/pool.utils'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import type { usePool } from '@/dex/queries/pool.query'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries, maybes } from '@primitives/objects.utils'
import { POOL_TYPES } from '@ui/features/create-pool/constants'
import {
  createPoolTokenDecimalsField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolInitialPrices,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs } from '@ui/features/create-pool/types'
import { useFormSync } from '@ui/features/forms'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { getPoolAmounts, poolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery } from '@ui/features/queries/util'
import { decimalDiv, decimalMultiply } from '@ui/lib/decimal'
import type { useCreatePoolMutation } from './create-pool.mutation'
import type { CreatePoolContext } from './types'

/** Balance the read-only amounts in pool units, rounding each to its token precision. */
const getSeedAmounts = (values: CreatePoolInputs, rates: (Decimal | undefined)[]) => {
  // The SDK seeds wrapped metapools at [1, base LP virtual price].
  const firstRate = values.basePool_1 ? '1' : rates[0]
  return fromEntries(
    getCreatePoolInitialPriceIndices(values.tokenCount).map(index => [
      poolAmountField(index),
      maybes(
        [values.amount_0, firstRate, rates[index], values[createPoolTokenDecimalsField(index)]],
        (amount, first, rate, precision) =>
          Number(rate) ? decimalDiv(decimalMultiply(amount, first), rate, precision) : undefined,
      ),
    ]),
  )
}

export function useInitialLiquidity({
  deployment,
  inputs,
  pool,
  rates,
}: {
  deployment: ReturnType<typeof useCreatePoolMutation>
  inputs: FormValues<CreatePoolInputs, CreatePoolContext>
  pool: ReturnType<typeof usePool>
  rates: (Decimal | undefined)[]
}) {
  const { values } = inputs
  const { chainId, poolAddress } = inputs.context
  const { tokenCount, addLiquidity, poolType, basePool_1 } = values
  const { isPending, isSuccess } = deployment
  const preview = addLiquidity && !poolAddress && !isPending && !isSuccess
  const enabled = addLiquidity && isSuccess

  const amounts = getPoolAmounts(inputs.params, tokenCount)
  const isWrapped = hasWrapped(pool.data) ?? !!basePool_1
  const decimals = mapQuery(pool, data => data?.[`${getCoinField(isWrapped)}Decimals`])

  const params = { amounts, decimals: decimals.data, isWrapped }
  const deposit = useDepositMutation({ context: inputs.context, tokenCount })
  const isSeed = usePoolIsSeed({ chainId, poolAddress }, enabled && !deposit.isSuccess)
  const expectedLp = useDepositExpectedLp({ ...inputs.context, ...params }, isSeed.data === true)

  const previewRates: (Decimal | undefined)[] =
    poolType && POOL_TYPES[poolType].requiresInitialPrices
      ? ['1', ...getCreatePoolInitialPrices(values, tokenCount)]
      : rates
  useFormSync(inputs, getSeedAmounts(values, previewRates), preview)

  const onSubmit = () => deposit.mutate(params)

  return { ...deposit, onSubmit, decimals, expectedLp, isSeed }
}
