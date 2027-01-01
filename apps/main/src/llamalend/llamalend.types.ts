import type { IChainId, INetworkName } from '@curvefi/llamalend-api/lib/interfaces'
import type { LendMarketTemplate } from '@curvefi/llamalend-api/lib/lendMarkets'
import type { MintMarketTemplate } from '@curvefi/llamalend-api/lib/mintMarkets'
import type { UserMarketQuery } from '@evm-ui/queries/query-types'
import type { NetworkDef } from '@legacy-ui/utils'
import type { RouteProvider } from '@primitives/router.utils'
import type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
import type { AllowUndefined } from '@ui/features/queries/util'

export type LlamaNetwork<ChainId extends IChainId = IChainId> = NetworkDef<INetworkName, ChainId>
export type NetworkDict<ChainId extends IChainId = IChainId> = Record<ChainId, LlamaNetwork<ChainId>>

export type MarketTemplate = MintMarketTemplate | LendMarketTemplate

export type MarketMutationContext<T = IChainId> = AllowUndefined<UserMarketQuery<T>, 'marketId' | 'userAddress'>
export type { SlippageParams } from '@ui/features/forms/slippage/slippage.utils'
export type RouteProviderParams = { allowedRouteProviders: readonly RouteProvider[] | undefined }
export type LoanFormContext<T = IChainId> = MarketMutationContext<T> & SlippageParams & RouteProviderParams

export type UserPositionStatusKey =
  'healthy' | 'softLiquidation' | 'hardLiquidation' | 'fullyConverted' | 'incompleteConversion'
export type UserPositionStatus = UserPositionStatusKey | undefined
