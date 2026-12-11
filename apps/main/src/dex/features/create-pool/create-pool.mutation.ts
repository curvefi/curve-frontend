import type { ContractTransactionResponse } from 'ethers'
import { useCallback, useState } from 'react'
import { useConnection } from 'wagmi'
import { getCreatePoolImplementation } from '@/dex/queries/create-pool/create-pool-query.helpers'
import { createPoolValidationSuite } from '@/dex/queries/create-pool/create-pool.validation'
import type { CreatePoolQuery } from '@/dex/queries/create-pool/types'
import { requireLib } from '@evm-ui/features/connect-wallet'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Address, Hex } from '@primitives/address.utils'
import { getCreatePoolInitialPrices, getCreatePoolTokens } from '@ui/features/create-pool/create-pool.utils'
import { invalidateLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'
import { useCreatedPools } from '@ui/features/storage/useSessionStorage'
import { t } from '@ui/lib/i18n'
import type { CreatePoolFormValues, CreatePoolMutation } from './types'

const deployPool = (curve: CurveApi, params: CreatePoolQuery) => {
  const [type, impl, args] = getCreatePoolImplementation(curve, params)
  switch (type) {
    case 'plain':
      return impl.deployPlainPool(...args)
    case 'meta':
      return impl.deployMetaPool(...args)
    case 'twoCrypto':
      return impl.deployPool(...args)
    case 'triCrypto':
      return impl.deployPool(...args)
  }
}

const getDeployedPoolAddress = (curve: CurveApi, params: CreatePoolQuery, transaction: ContractTransactionResponse) => {
  const [type, impl] = getCreatePoolImplementation(curve, params)
  switch (type) {
    case 'plain':
      return impl.getDeployedPlainPoolAddress(transaction)
    case 'meta':
      return impl.getDeployedMetaPoolAddress(transaction)
    case 'twoCrypto':
    case 'triCrypto':
      return impl.getDeployedPoolAddress(transaction)
  }
}

export const useCreatePoolMutation = ({ chainId, networkId }: { chainId: number; networkId: string }) => {
  const { address: userAddress } = useConnection()
  const [, setCreatedPools] = useCreatedPools(networkId)
  const [result, setResult] = useState<{ params: CreatePoolMutation; pool?: Address }>()
  const { mutate, data, error, isPending, status } = useEvmMutation({
    mutationKey: [{ name: 'createPool', chainId, userAddress }] as const,
    buildContext: (params: CreatePoolMutation, context) => ({
      ...context,
      curve: requireLib('curveApi'),
      // The validation suite runs before this context is built.
      query: { ...params, chainId, userAddress } as CreatePoolQuery,
    }),
    validationSuite: createPoolValidationSuite,
    validationParams: { chainId, userAddress },
    mutationFn: async (params, { curve, query }) => {
      setResult({ params })
      const transaction = await deployPool(curve, query)
      return { hash: transaction.hash as Hex, transaction }
    },
    pendingMessage: () => t`Deploying pool`,
    confirmingMessage: () => t`Waiting for pool deployment confirmation`,
    successMessage: () => t`Pool deployment confirmed`,
    syncWithChain: async ({ transaction }, _receipt, params, { curve, query }) => {
      const [, impl] = getCreatePoolImplementation(curve, query)
      const pool = (await getDeployedPoolAddress(curve, query, transaction)) as Address
      setResult(current => (current?.params === params ? { params, pool } : current))
      setCreatedPools(pools => [...new Set([...pools, pool])])
      await Promise.all([impl.fetchRecentlyDeployedPool(pool), invalidateLitePoolList({ chainId })])
    },
  })

  const onSubmit = useCallback(
    (values: CreatePoolFormValues) =>
      mutate({
        ...values,
        coins: getCreatePoolTokens(values, values.tokenCount).map(token => token?.address),
        initialPrices: getCreatePoolInitialPrices(values, values.tokenCount),
      }),
    [mutate],
  )

  return { data, createdPool: result?.pool, error, isPending, status, onSubmit }
}
