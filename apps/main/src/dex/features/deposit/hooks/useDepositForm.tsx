import { useEffect, useMemo } from 'react'
import { useConnection } from 'wagmi'
import { getSlippageType } from '@/dex/components/PagePool/utils'
import { usePoolTokens } from '@/dex/features/pool/usePoolTokens'
import { usePoolContext } from '@/dex/features/pool-context'
import { usePoolIsSeed } from '@/dex/hooks/usePoolIsSeed'
import { hasWrapped } from '@/dex/pool.utils'
import { useDepositPriceImpact } from '@/dex/queries/deposit/deposit-bonus.query'
import { useDepositExpectedLp } from '@/dex/queries/deposit/deposit-expected.query'
import { useSeedAmounts } from '@/dex/queries/deposit/deposit-seed-amounts.query'
import { usePoolCurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { usePoolGaugeStatus } from '@/dex/queries/pool-gauge-status.query'
import { useUserPoolBoost } from '@/dex/queries/user-pool-boost.query'
import { isLoading, useWallet } from '@evm-ui/features/connect-wallet'
import { isLiteChain } from '@evm-ui/features/connect-wallet/lib/wagmi/chains'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { isValidAddress } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { fromEntries } from '@primitives/objects.utils'
import { useFormSync } from '@ui/features/forms'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { type FormValues, useFormValues } from '@ui/features/forms/useFormValues'
import {
  getPoolAmounts,
  getPoolDefaultValues,
  poolAmountField,
  type PoolDepositComputed,
  type PoolDepositValues,
  poolMaxAmountField,
} from '@ui/features/pool-forms/pool-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import { useDepositMutation } from '../deposit.mutation'
import { depositFormValidationSuite } from '../deposit.validation'
import type { UserDepositParams } from '../types'
import { useDepositMaxAmounts } from './useDepositMaxAmounts'

const getDepositDefaults = (tokenCount: number, isWrapped: boolean, slippage: Decimal) => ({
  ...getPoolDefaultValues(tokenCount),
  isWrapped,
  slippage,
  stake: false,
})

/** When seeding the pool, applies the returned amounts to the form based on the 1st value. */
function useForceSeedAmounts(
  params: UserDepositParams,
  { data: isSeed }: QueryProp<boolean>,
  { update }: Pick<FormValues<PoolDepositValues>, 'update'>,
) {
  const { data: amounts, isLoading } = useSeedAmounts(params, isSeed === true && !!Number(params.amounts?.[0]))
  useEffect(() => {
    if (isSeed && amounts)
      update(fromEntries(amounts.map((amount, index) => [poolAmountField(index), amount])), { mode: 'automatic' })
  }, [update, isSeed, amounts])
  return { isLoading }
}

export const useDepositForm = ({ maxSlippage }: { maxSlippage: Decimal }) => {
  const {
    chainId,
    poolAddress,
    pool: poolQuery,
    isWrapped: initialWrapped,
    setIsWrapped,
    blockchainId,
    api,
  } = usePoolContext()
  const { data: pool, isLoading: isPoolLoading } = poolQuery
  const { address: userAddress } = useConnection()
  const nativeToken = api?.getNetworkConstants().NATIVE_TOKEN
  const initialTokenCount = (initialWrapped ? pool?.wrappedCoins : pool?.underlyingCoins)?.length ?? 0
  const userDefaultValues = useMemo(
    () => getDepositDefaults(initialTokenCount, initialWrapped, maxSlippage),
    [initialTokenCount, initialWrapped, maxSlippage],
  )
  const inputs = useFormValues<PoolDepositValues, UserPoolParams>({
    defaultValues: { ...userDefaultValues, isBalanced: false, tokenIndex: 0 },
    context: { chainId, poolAddress, userAddress },
  })
  const { update, reset, values } = inputs
  const { connect, connectState, wallet } = useWallet()

  const { isWrapped } = values
  const canDepositWrapped = hasWrapped(pool)

  const { tokens, tokenAddresses, tokenCount, decimals, balances } = usePoolTokens({
    chainId,
    blockchainId,
    pool,
    userAddress,
    isWrapped,
  })
  const reserves = usePoolCurrencyReserves(inputs.params)
  const isSeed = usePoolIsSeed(inputs.params)
  const canStake = combineQueries(
    [poolQuery, isSeed],
    (pool, seed) =>
      !seed && isValidAddress(pool.gauge?.address) && isValidAddress(pool.curve.constants.ALIASES.deposit_and_stake),
  )
  const gaugeStatus = usePoolGaugeStatus(inputs.params, values.stake)

  // Apply the resolved pool's default without replacing a user's slippage choice.
  useFormSync(inputs, { slippage: maxSlippage }, pool != null && !inputs.isTouched('slippage'))

  useEffect(() => setIsWrapped(isWrapped), [isWrapped, setIsWrapped])

  useEffect(
    () => update({ ...getPoolDefaultValues(tokenCount), isBalanced: false, tokenIndex: 0 }, { mode: 'automatic' }),
    [isWrapped, tokenCount, update],
  )

  useEffect(() => {
    if (isSeed.data && canDepositWrapped) update({ isWrapped: true }, { mode: 'automatic' })
  }, [canDepositWrapped, update, isSeed.data])

  const queryParams = { ...inputs.params, decimals, amounts: getPoolAmounts(inputs.params, tokenCount) }
  const expectedLp = q(useDepositExpectedLp(queryParams))
  const showBoost = values.stake && !isLiteChain(chainId)
  const boost = useUserPoolBoost(inputs.params) // TODO: Show projected boost when Curve JS accepts the additional staked LP amount.
  const priceImpact = useDepositPriceImpact(queryParams, isSeed.data === false)
  const seedAmounts = useForceSeedAmounts(queryParams, isSeed, inputs)
  const maxAmounts = useDepositMaxAmounts({ params: queryParams, tokenAddresses, balances, nativeToken })

  const {
    onSubmit,
    isPending,
    error: depositError,
  } = useDepositMutation({ chainId, poolAddress, tokenCount, onReset: () => reset(userDefaultValues) })

  const isDerivingSeedAmounts = isSeed.data === true && seedAmounts.isLoading
  const form = useFormValidation<PoolDepositValues, UserPoolParams, PoolDepositComputed>({
    inputs,
    validation: depositFormValidationSuite,
    computed: {
      decimals: mapQuery(poolQuery, () => decimals),
      expectedLp,
      isSeed,
      canStake,
      ...fromEntries(maxAmounts.map((max, index) => [poolMaxAmountField(index), max])),
    },
    isSubmitting: isPending,
    disabled: pool == null || isDerivingSeedAmounts || shouldBlockTransaction(priceImpact, isSeed.data === false),
  })

  return {
    form,
    params: queryParams,
    expectedLp,
    priceImpact,
    boost: showBoost ? boost : undefined,
    slippageType: getSlippageType(pool),
    reserves: mapQuery(reserves, reserves => reserves.tokens.map(t => t.balance)),
    isSeed,
    decimals: mapQuery(poolQuery, () => decimals),
    canDepositWrapped,
    staking: canStake.data
      ? {
          checked: values.stake,
          gaugeStatus: gaugeStatus.data,
          onChange: (stake: boolean) => update({ stake }, { mode: 'immediate' }),
        }
      : undefined,
    // Seed deposit derives amounts from the first.
    inputsDisabled: isPending || (isSeed.data !== false && ('first-only' as const)),
    tokens,
    maxAmounts,
    wallet: { connect, isConnected: !!wallet, isConnecting: isLoading(connectState) },
    userAddress,
    onSubmit: form.handleSubmit(onSubmit),
    isPending,
    isLoading: isPoolLoading || form.isLoading || priceImpact.isLoading || isDerivingSeedAmounts,
    error: depositError ?? form.error,
  }
}
