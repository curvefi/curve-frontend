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
import { invalidateLitePoolList } from '@ui/features/pool-list/lite-pool-list.query'
import { useCreatedPools } from '@ui/features/storage/useSessionStorage'
import { t } from '@ui/lib/i18n'
import type { CreatePoolFormValues, CreatePoolMutation } from './types'

const deployPool = async (curve: CurveApi, params: CreatePoolQuery) => {
  const [type, impl, args] = getCreatePoolImplementation(curve, params)
  switch (type) {
    case 'plain':
      return await impl.deployPlainPool(...args)
    case 'meta':
      return await impl.deployMetaPool(...args)
    case 'twoCrypto':
      return await impl.deployPool(...args)
    case 'triCrypto':
      return await impl.deployPool(...args)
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
      const transaction = await deployPool(curve, { ...params, chainId, userAddress: userAddress! })
      return { hash: transaction.hash as Hex, transaction, values: params.values }
    },
    pendingMessage: () => t`Confirm pool deployment in your wallet`,
    confirmingMessage: () => t`Waiting for pool deployment confirmation`,
    successMessage: () => t`Pool deployment confirmed`,
    onSuccess: async ({ transaction }, _receipt, params, { curve }) => {
      const [type, impl] = getCreatePoolImplementation(curve, { ...params, chainId, userAddress: userAddress! })
      const pool = (await {
        plain: () => curve.stableNgFactory.getDeployedPlainPoolAddress(transaction),
        meta: () => curve.stableNgFactory.getDeployedMetaPoolAddress(transaction),
        twoCrypto: () => curve.twocryptoFactory.getDeployedPoolAddress(transaction),
        triCrypto: () => curve.tricryptoFactory.getDeployedPoolAddress(transaction),
      }[type]()) as Address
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
