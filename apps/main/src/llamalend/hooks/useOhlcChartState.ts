import { useConnection } from 'wagmi'
import { getMarketEndpoint } from '@/llamalend/llama.utils'
import { useMarketOraclePrice } from '@/llamalend/queries/market/market-oracle-price.query'
import { useUserPrices } from '@/llamalend/queries/user/user-prices.query'
import { getPricesApiBlockchainId } from '@curvefi/prices-api'
import type { MarketType } from '@evm-ui/types/market'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { QueryProp, Range } from '@ui/features/queries/util'
import { useLlammaOhlcChartStateModel } from './useLlammaOhlcChartStateModel'

type UseOhlcChartStateProps = {
  marketType: MarketType
  chainId: number
  blockchainId: string
  marketId: string | undefined
  previewPrices: Range<Decimal> | undefined
  controllerAddress: Address | undefined
  ammAddress: QueryProp<Address>
}

export const useOhlcChartState = ({
  marketType,
  chainId,
  blockchainId,
  marketId,
  previewPrices,
  ammAddress,
  controllerAddress,
}: UseOhlcChartStateProps) => {
  const { address: userAddress } = useConnection()
  const userPrices = useUserPrices({ chainId, marketId, userAddress })
  const { data: oraclePrice } = useMarketOraclePrice({ chainId, marketId })

  return useLlammaOhlcChartStateModel({
    endpoint: getMarketEndpoint(marketType),
    chainKey: chainId,
    marketId,
    network: getPricesApiBlockchainId(blockchainId),
    controllerAddress,
    llammaAddress: ammAddress,
    oraclePrice,
    userPrices,
    previewPrices,
  })
}
