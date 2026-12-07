import { useCallback } from 'react'
import { useConnection } from 'wagmi'
import { getCreatePoolImplementation } from '@/dex/queries/create-pool/create-pool-query.helpers'
import { createPoolValidationSuite } from '@/dex/queries/create-pool/create-pool.validation'
import type { CreatePoolQuery } from '@/dex/queries/create-pool/types'
import { requireLib } from '@evm-ui/features/connect-wallet'
import type { CurveApi } from '@evm-ui/features/connect-wallet/lib/types'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import type { Address, Hex } from '@primitives/address.utils'
import { getCreatePoolTokens } from '@ui/features/create-pool/create-pool.utils'
import { invalidateLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'
import { useCreatedPools } from '@ui/features/storage/useSessionStorage'
import { t } from '@ui/lib/i18n'
import type { CreatePoolFormValues, CreatePoolMutation } from './types'

const deployPool = async (curve: CurveApi, params: CreatePoolQuery) => {
  const [type, impl, args] = getCreatePoolImplementation(curve, params)
  switch (type) {
    case 'plain': {
      const transaction = await impl.deployPlainPool(...args)
      return { hash: transaction.hash as Hex, pool: (await impl.getDeployedPlainPoolAddress(transaction)) as Address }
    }
    case 'meta': {
      const transaction = await impl.deployMetaPool(...args)
      return { hash: transaction.hash as Hex, pool: (await impl.getDeployedMetaPoolAddress(transaction)) as Address }
    }
    case 'twoCrypto': {
      const transaction = await impl.deployPool(...args)
      return { hash: transaction.hash as Hex, pool: (await impl.getDeployedPoolAddress(transaction)) as Address }
    }
    case 'triCrypto': {
      const transaction = await impl.deployPool(...args)
      return { hash: transaction.hash as Hex, pool: (await impl.getDeployedPoolAddress(transaction)) as Address }
    }
  }
}

export const useCreatePoolMutation = ({ chainId, networkId }: { chainId: number; networkId: string }) => {
  const { address: userAddress } = useConnection()
  const [, setCreatedPools] = useCreatedPools(networkId)
  const { mutate, data, error, isPending, isSuccess, status } = useEvmMutation({
    mutationKey: [{ name: 'createPool', chainId, userAddress }] as const,
    buildContext: (_variables: CreatePoolMutation, context) => ({ ...context, curve: requireLib('curveApi') }),
    validationSuite: createPoolValidationSuite,
    validationParams: { chainId, userAddress },
    mutationFn: async (params: CreatePoolMutation, { curve }) => {
      const deployment = await deployPool(curve, { ...params, chainId, userAddress: userAddress! })
      return { ...deployment, values: params.values }
    },
    pendingMessage: () => t`Deploying pool`,
    confirmingMessage: () => t`Waiting for pool deployment confirmation`,
    successMessage: () => t`Pool deployment confirmed`,
    syncWithChain: async ({ pool }, _receipt, params, { curve }) => {
      const [, impl] = getCreatePoolImplementation(curve, { ...params, chainId, userAddress: userAddress! })
      setCreatedPools(pools => [...new Set([...pools, pool])])
      await impl.fetchRecentlyDeployedPool(pool)
      await invalidateLitePoolList({ chainId })
    },
  })

  const onSubmit = useCallback(
    (values: CreatePoolFormValues) =>
      mutate({
        ...values,
        coins: getCreatePoolTokens(values, values.tokenCount).map(token => token?.address),
        values,
      } as CreatePoolMutation),
    [mutate],
  )

  return { data, error, isPending, isSuccess, status, onSubmit, mutate }
}
