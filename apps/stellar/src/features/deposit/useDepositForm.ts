import { useEffect, useMemo } from 'react'
import { asAddress } from '@/stellar/features/connect-wallet/address'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { useDepositPriceImpact } from '@/stellar/features/deposit/useDepositPriceImpact'
import { usePoolTokens } from '@/stellar/features/pool/usePoolTokens'
import { STELLAR_SLIPPAGE_TYPE } from '@/stellar/lib/pool.constants'
import { useDepositMutation } from '@/stellar/mutations/deposit.mutation'
import { useExpectedLp } from '@/stellar/queries/pool/expected-lp.query'
import { usePoolConfig } from '@/stellar/queries/pool/pool-config.query'
import { usePoolReserves } from '@/stellar/queries/pool/pool-reserves.query'
import { usePoolIsSeed } from '@/stellar/queries/pool/pool-supply.query'
import type { PoolFormContext, PoolQuery } from '@/stellar/queries/query-types'
import { depositFormValidationSuite } from '@/stellar/queries/validation/deposit.validation'
import { fromEntries, maybe } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import {
  getPoolAmounts,
  getPoolDefaultValues,
  type PoolDepositComputed,
  type PoolDepositValues,
  poolMaxAmountField,
} from '@ui/features/pool-forms/pool-form.utils'
import { mapQuery, q } from '@ui/features/queries/util'
import { useUserProfileStore } from '@ui/features/user-profile/store'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'

export function useDepositForm(poolParams: PoolQuery) {
  const { network, pool } = poolParams
  const { address: account, connect, isConnected, isConnecting } = useWallet()
  const config = usePoolConfig(poolParams)
  const tokenAddresses = mapQuery(config, config => config.tokens)
  const tokenCount = tokenAddresses.data?.length

  const userDefaultValues = useMemo(
    () => ({ ...maybe(tokenCount, getPoolDefaultValues), isBalanced: false }),
    [tokenCount],
  )
  const slippage = useUserProfileStore(state => state.maxSlippage[STELLAR_SLIPPAGE_TYPE])
  const inputs = useFormValues<PoolDepositValues, PoolFormContext>({
    defaultValues: { ...userDefaultValues, isWrapped: false, tokenIndex: 0 },
    context: { network, pool, account, slippage },
  })
  const { reset } = inputs

  useEffect(() => reset(userDefaultValues), [reset, userDefaultValues])

  const { tokens, poolDecimals: decimals, maxAmounts } = usePoolTokens({ ...inputs.params, tokenAddresses })
  const isSeed = usePoolIsSeed(inputs.params)
  const queryParams = {
    ...inputs.params,
    decimals: decimals.data,
    isSeed: isSeed.data,
    amounts: getPoolAmounts(inputs.params, tokenCount),
  }
  const expectedLp = useExpectedLp({ ...queryParams, isDeposit: true })
  const priceImpact = useDepositPriceImpact(queryParams, expectedLp)

  const {
    onSubmit,
    isPending,
    error: depositError,
  } = useDepositMutation({
    context: inputs.context,
    tokens: tokenAddresses.data,
    onReset: () => reset(userDefaultValues),
  })

  const form = useFormValidation<PoolDepositValues, PoolFormContext, PoolDepositComputed>({
    inputs,
    validation: depositFormValidationSuite(slippage),
    computed: {
      decimals,
      isSeed,
      expectedLp,
      ...fromEntries(maxAmounts?.map((max, index) => [poolMaxAmountField(index), max]) ?? []),
    },
    isSubmitting: isPending,
    disabled: shouldBlockTransaction(priceImpact, isSeed.data !== true),
  })

  return {
    form,
    decimals,
    isSeed,
    reserves: q(usePoolReserves(form.params)),
    params: { ...form.params, tokenCount, maxAmounts: maxAmounts?.map(q => q.data) },
    onSubmit: form.handleSubmit(onSubmit),
    isPending,
    inputsDisabled: isPending,
    isLoading: form.isLoading || priceImpact.isLoading,
    wallet: { connect, isConnected, isConnecting },
    userAddress: asAddress(account),
    error: depositError ?? form.error,
    tokens,
    maxAmounts,
  }
}
