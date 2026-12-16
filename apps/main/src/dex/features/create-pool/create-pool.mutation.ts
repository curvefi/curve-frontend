import type { ContractTransactionResponse } from 'ethers'
import { useState } from 'react'
import { useConnection } from 'wagmi'
import { getCreatePoolImplementation } from '@/dex/queries/create-pool/create-pool-query.helpers'
import { createPoolValidationSuite } from '@/dex/queries/create-pool/create-pool.validation'
import type { CreatePoolQuery } from '@/dex/queries/create-pool/types'
import { requireLib } from '@evm-ui/features/connect-wallet'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Address, Hex } from '@primitives/address.utils'
import type { CreatePoolInputs } from '@ui/features/create-pool/types'
import { invalidateLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'
import { useCreatedPools } from '@ui/features/storage/useSessionStorage'
import { t } from '@ui/lib/i18n'
import { getDeploymentParams } from './create-pool.utils'
import type { CreatedPool, CreatePoolMutation } from './types'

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
  const [data, setData] = useState<CreatedPool>()
  const { mutate, error, isPending, isSuccess, status } = useEvmMutation({
    mutationKey: [{ name: 'createPool', chainId, userAddress }] as const,
    buildContext: ({ values, ...params }: CreatePoolMutation, context) => ({
      ...context,
      curve: requireLib('curveApi'),
      // The validation suite runs before this context is built.
      query: { ...params, chainId, userAddress } as CreatePoolQuery,
    }),
    validationSuite: createPoolValidationSuite,
    validationParams: { chainId, userAddress },
    mutationFn: async (_, { curve, query }) => {
      const transaction = await deployPool(curve, query)
      return { hash: transaction.hash as Hex, transaction }
    },
    pendingMessage: () => t`Deploying pool`,
    confirmingMessage: () => t`Waiting for pool deployment confirmation`,
    successMessage: () => t`Pool deployment confirmed`,
    syncWithChain: async ({ transaction }, _receipt, { values }, { curve, query }) => {
      const [, impl] = getCreatePoolImplementation(curve, query)
      const pool = (await getDeployedPoolAddress(curve, query, transaction)) as Address
      setData({ pool, values, userAddress: query.userAddress })
      setCreatedPools(pools => [...new Set([...pools, pool])])
      await impl.fetchRecentlyDeployedPool(pool)
      await invalidateLitePoolList({ chainId })
    },
  })

  return {
    data,
    error,
    isPending,
    isSuccess,
    status,
    onSubmit: (values: CreatePoolInputs) => mutate({ ...getDeploymentParams(values), values }),
  }
}
