import { useCallback, useEffect, useRef } from 'react'
import { asStellarContract, type StellarContract } from '@/stellar/features/connect-wallet/address'
import { useDepositMutation } from '@/stellar/mutations/deposit.mutation'
import { useExpectedLp } from '@/stellar/queries/pool/expected-lp.query'
import { usePoolIsSeed } from '@/stellar/queries/pool/pool-supply.query'
import { getCreatePoolDecimals, getCreatePoolTokens } from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs, CreatePoolTokenFields, CreatePoolComputed } from '@ui/features/create-pool/types'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { getPoolAmounts, getPoolMaxAmounts, type PoolTokenValues } from '@ui/features/pool-forms/pool-form.utils'
import { q } from '@ui/features/queries/util'
import type { CreatePoolFormContext } from './types'

type InitialLiquidityValues = PoolTokenValues & CreatePoolTokenFields & Pick<CreatePoolInputs, 'tokenCount'>
type InitialLiquidityForm = InitialLiquidityValues & CreatePoolComputed

/** Loads post-deployment quotes and starts a regular deposit once; retries use the same deposit mutation. */
export const useInitialLiquidity = ({
  inputs,
  pool,
  autoDeposit,
  decimals,
}: {
  inputs: FormValues<CreatePoolInputs, CreatePoolFormContext>
  pool: StellarContract | undefined
  autoDeposit: InitialLiquidityForm | false | undefined
  decimals: (number | undefined)[] | undefined
}) => {
  const { params } = inputs
  const { network, tokenCount } = params
  const depositStartedRef = useRef(false) // Mutation flags update on the next render; this synchronous guard also prevents StrictMode effect replay.
  const isSeed = usePoolIsSeed({ network, pool })
  const expectedLp = useExpectedLp({
    network,
    pool,
    amounts: getPoolAmounts(params, tokenCount),
    decimals,
    isSeed,
    isDeposit: true,
  })
  const { mutate, error, isPending, isSuccess, status } = useDepositMutation({ context: inputs.context })
  const onSubmit = useCallback(
    (values: InitialLiquidityForm) => {
      depositStartedRef.current = true // Manual retries also prevent automatic resubmission when queries recover.
      mutate({
        pool,
        tokens: getCreatePoolTokens(values, values.tokenCount).map(token => asStellarContract(token?.address)),
        expectedLp: expectedLp.data,
        slippage: '0', // Initial liquidity must receive the full quoted LP amount.
        maxAmounts: getPoolMaxAmounts(values, values.tokenCount),
        isSeed: isSeed.data,
        seedOnly: true, // fails validation if someone else seeded the pool before us, when isSeed.data is false
        decimals: getCreatePoolDecimals(values, values.tokenCount),
        amounts: getPoolAmounts(values, values.tokenCount),
      })
    },
    [mutate, pool, expectedLp.data, isSeed.data],
  )

  const preparationError = isSeed.error ?? expectedLp.error
  useEffect(() => {
    // Deployment locks the form, then supplies the pool address. Resume its requested deposit once the quote loads.
    if (
      autoDeposit &&
      !depositStartedRef.current &&
      expectedLp.data &&
      !preparationError // Failed refetches retain cached data; do not auto-submit that quote.
    ) {
      onSubmit(autoDeposit)
    }
  }, [autoDeposit, expectedLp.data, preparationError, onSubmit])

  const isPreparing = !!autoDeposit && !isSuccess && !error && !preparationError

  return {
    onSubmit,
    expectedLp: q(expectedLp),
    isSuccess,
    status,
    isPending: isPending || isPreparing,
    isLoading: isPending || isPreparing || isSeed.isLoading || expectedLp.isLoading,
    error: error ?? isSeed.error,
  }
}
