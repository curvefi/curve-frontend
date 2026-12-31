import { METAPOOL_TOKEN_COUNT } from '@/dex/queries/create-pool/create-pool.constants'
import type { NetworkConfig } from '@/dex/types/main.types'
import { useTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { completeArray, zip } from '@primitives/array.utils'
import { fromEntries, notFalsy, notFalsyArray } from '@primitives/objects.utils'
import { POOL_TYPES } from '@ui/features/create-pool/constants'
import {
  createPoolInitialPriceField,
  getCreatePoolInitialPriceIndices,
  getCreatePoolTokens,
  getTokenSwap,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs, CreatePoolToken } from '@ui/features/create-pool/types'
import { useFormSync } from '@ui/features/forms'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { getPoolAmounts } from '@ui/features/pool-forms/pool-form.utils'
import { combineQueries } from '@ui/features/queries/combine'
import { useShallowData } from '@ui/hooks/useShallowData'
import { decimalMultiply, decimalSum } from '@ui/lib/decimal'
import { getRelativePrice, getTokenUpdates } from './create-pool.utils'
import type { CreatePoolContext } from './types'
import { useCreatePoolAssets } from './useCreatePoolAssets'
import { useCreatePoolTokenOptions } from './useCreatePoolTokenOptions'

export function useCreatePoolTokens({
  network,
  inputs,
  inputsDisabled,
}: {
  network: NetworkConfig
  inputs: FormValues<CreatePoolInputs, CreatePoolContext>
  inputsDisabled: boolean
}) {
  const { values, dirtyFields, update, params } = inputs
  const { chainId, userAddress, tokenCount, poolType, addLiquidity } = params

  const pool = poolType && POOL_TYPES[poolType]
  const allowMeta =
    network.stableswapFactory &&
    tokenCount === METAPOOL_TOKEN_COUNT &&
    !values.basePool_1 &&
    (!pool || pool.supportsTokenOracles)
  const options = useCreatePoolTokenOptions({ chainId, blockchainId: network.blockchainId, allowMeta })

  const selectedTokens = getCreatePoolTokens(params, tokenCount)
  const addresses = selectedTokens.map(token => token?.address)
  const tokenAddresses = useShallowData(notFalsy(...addresses))
  const { tokens, prices } = useCreatePoolAssets(inputs, selectedTokens, tokenAddresses, pool?.supportsTokenOracles)
  const balances = useTokenBalances({ chainId, userAddress, tokenAddresses }, addLiquidity)
  const maxAmounts = completeArray(addresses)?.map(address => balances[address])

  // Suggest names until the user edits them.
  const symbols = notFalsy(...tokens.map(token => token?.symbol))
  useFormSync(inputs, { poolName: symbols.join('/') || undefined }, !dirtyFields.poolName)
  useFormSync(inputs, { symbol: symbols.join('') || undefined }, !dirtyFields.symbol)

  // Fill missing initial prices once. Market updates must not overwrite an entered price.
  const quote = values.token_0 && prices[values.token_0].data
  const initialPrices = getCreatePoolInitialPriceIndices(tokenCount).flatMap(index => {
    const field = createPoolInitialPriceField(index)
    if (values[field]) return []
    const address = addresses[index]
    const price = getRelativePrice(address && prices[address].data, quote)
    return notFalsyArray(price && [[field, price] as const])
  })
  useFormSync(inputs, fromEntries(initialPrices), !!pool?.requiresInitialPrices && !inputsDisabled)

  const amounts = getPoolAmounts(values, tokenCount)

  return {
    ...options,
    tokens,
    maxAmounts,
    totalDepositValueUsd: combineQueries(
      tokenAddresses.map(address => prices[address]),
      (...rates) =>
        rates.length === tokenCount
          ? decimalSum(...zip(amounts, rates).map(([amount, rate]) => decimalMultiply(amount, rate)))
          : undefined,
    ),
    setTokens: (next: (CreatePoolToken | undefined)[]) =>
      update(getTokenUpdates(values, next, chainId), { mode: 'immediate' }),
    swapTokens: (indexFrom: number) => {
      const { tokens, amounts, prices } = getTokenSwap(values, indexFrom)
      update({ ...getTokenUpdates(values, tokens, chainId), ...amounts, ...prices }, { mode: 'immediate' })
    },
  }
}
