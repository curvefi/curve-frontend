import { requireLib } from '@evm-ui/features/connect-wallet'
import { hydratedQueryFactory } from '@evm-ui/hooks/useHydratedQuery'
import { createEstimateGasHook } from '@evm-ui/queries/gas-info.query'
import { getCreatePoolImplementation } from './create-pool-query.helpers'
import { createPoolValidationSuite } from './create-pool.validation'
import type { CreatePoolParams, CreatePoolQuery } from './types'

export const { useQuery: useEstimateGasCreatePool } = hydratedQueryFactory({
  queryKey: ({
    chainId,
    userAddress,
    poolType,
    poolName,
    symbol,
    coins,
    amplification,
    basePool,
    fee,
    feeMultiplier,
    priceOracleAveragingWindow,
    assetTypes,
    oracleAddresses,
    oracleMethods,
    gamma,
    midFee,
    outFee,
    allowedExtraProfit,
    feeGamma,
    adjustmentStep,
    movingAverageHalfTime,
    initialPrices,
    implementationIndex,
  }: CreatePoolParams) =>
    ({
      name: 'estimateGas.createPool',
      chainId,
      userAddress,
      poolType,
      poolName,
      symbol,
      coins,
      amplification,
      basePool,
      fee,
      feeMultiplier,
      priceOracleAveragingWindow,
      assetTypes,
      oracleAddresses,
      oracleMethods,
      gamma,
      midFee,
      outFee,
      allowedExtraProfit,
      feeGamma,
      adjustmentStep,
      movingAverageHalfTime,
      initialPrices,
      implementationIndex,
    }) as const,
  queryFn: async (params: CreatePoolQuery) => {
    const [type, impl, args] = getCreatePoolImplementation(requireLib('curveApi'), params)
    switch (type) {
      case 'plain':
        return await impl.estimateGas.deployPlainPool(...args)
      case 'meta': {
        // SDK estimate takes assetType before emaTime; only this call site reorders deployment arguments.
        const [
          basePool,
          name,
          symbol,
          coin,
          amplification,
          fee,
          feeMultiplier,
          emaTime,
          implementation,
          assetType,
          method,
          oracle,
        ] = args
        return await impl.estimateGas.deployMetaPool(
          basePool,
          name,
          symbol,
          coin,
          amplification,
          fee,
          feeMultiplier,
          assetType,
          emaTime,
          implementation,
          method,
          oracle,
        )
      }
      case 'twoCrypto':
        return await impl.estimateGas.deployPool(...args)
      case 'triCrypto':
        return await impl.estimateGas.deployPool(...args)
    }
  },
  validationSuite: createPoolValidationSuite,
  category: 'dex.createPool',
})

export const useCreatePoolEstimateGas = createEstimateGasHook(useEstimateGasCreatePool)
