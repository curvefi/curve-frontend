import { useMemo } from 'react'
import type { Address } from 'viem'
import { useConnection } from 'wagmi'
import type { Chain } from '@curvefi/prices-api'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import { useTokenDecimals } from '@evm-ui/queries/token-decimals.query'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import { maybes } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery, q } from '@ui/features/queries/util'
import { useRefuelMutation } from '../mutations/refuel.mutation'
import { useRefuelPool } from '../queries/pools.query'
import type { RefuelCalculatedValues, RefuelFormContext, RefuelFormValues, Tokens } from '../types'
import { refuelFormValidationSuite } from '../validation/refuel.validation'

const userDefaultValues = { tokenAAmount: undefined, tokenBAmount: undefined } as const satisfies RefuelFormValues

const maybeToken = (token: { address: Address; symbol: string } | undefined, decimals: number | undefined) =>
  maybes([token, decimals], ({ address, symbol }, decimals) => ({ address, symbol, decimals }))

export const useRefuelForm = ({
  chainId,
  blockchainId,
  poolAddress,
}: {
  chainId: number
  blockchainId: Chain
  poolAddress: Address
}) => {
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<RefuelFormValues, RefuelFormContext>({
    defaultValues: userDefaultValues,
    context: { chainId, blockchainId, poolAddress, userAddress },
  })

  const pool = useRefuelPool(inputs.params)
  const [coinA, coinB] = useMemo(
    () => pool.data?.coins.toSorted((x, y) => x.poolIndex - y.poolIndex) ?? [],
    [pool.data?.coins],
  )

  const tokenADecimals = useTokenDecimals({ ...inputs.params, tokenAddress: coinA?.address })
  const tokenBDecimals = useTokenDecimals({ ...inputs.params, tokenAddress: coinB?.address })

  const tokenABalance = useTokenBalance({ ...inputs.params, tokenAddress: coinA?.address })
  const tokenBBalance = useTokenBalance({ ...inputs.params, tokenAddress: coinB?.address })

  const tokenAUsdRate = useTokenUsdRate({ chainId, tokenAddress: coinA?.address })
  const tokenBUsdRate = useTokenUsdRate({ chainId, tokenAddress: coinB?.address })

  const tokens = useMemo(
    (): Tokens | undefined =>
      maybes([maybeToken(coinA, tokenADecimals.data), maybeToken(coinB, tokenBDecimals.data)], (tokenA, tokenB) => ({
        tokenA,
        tokenB,
      })),
    [coinA, coinB, tokenADecimals.data, tokenBDecimals.data],
  )

  const {
    onSubmit,
    error: refuelError,
    isPending,
  } = useRefuelMutation({ chainId, poolAddress, tokens, userAddress, onReset: () => inputs.reset(userDefaultValues) })

  const form = useFormValidation<RefuelFormValues, RefuelFormContext, RefuelCalculatedValues>({
    inputs,
    validation: refuelFormValidationSuite,
    computed: { tokenADecimals, tokenBDecimals, maxTokenAAmount: tokenABalance, maxTokenBAmount: tokenBBalance },
    isSubmitting: isPending,
    disabled: tokens == null,
  })

  return {
    form,
    tokenA: {
      address: coinA?.address,
      symbol: coinA?.symbol,
      decimals: q(tokenADecimals),
      balance: q(tokenABalance),
      usdRate: q(tokenAUsdRate),
    },
    tokenB: {
      address: coinB?.address,
      symbol: coinB?.symbol,
      decimals: q(tokenBDecimals),
      balance: q(tokenBBalance),
      usdRate: q(tokenBUsdRate),
    },
    poolTvl: mapQuery(pool, p => p.tvlUsd),
    maxTokenAAmount: { ...q(tokenABalance), fieldName: 'maxTokenAAmount' as const },
    maxTokenBAmount: { ...q(tokenBBalance), fieldName: 'maxTokenBAmount' as const },
    isPending,
    isLoading: form.isLoading,
    userAddress,
    error: refuelError ?? form.error,
    onSubmit: form.handleSubmit(onSubmit),
  }
}
