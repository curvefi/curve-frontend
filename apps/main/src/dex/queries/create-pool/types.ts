import type { NgAssetType } from '@/dex/components/PageCreatePool/types'
import type { TwoCryptoImplementation } from '@curvefi/api/lib/constants/twoCryptoImplementations'
import type { ChainQuery, UserChainQuery } from '@evm-ui/queries/query-types'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import type { PoolType } from '@ui/features/create-pool/types'
import type { FieldsOf } from '@ui/lib/validation/types'

type CommonCreatePoolQuery = UserChainQuery & {
  poolName: string
  symbol: string
  coins: Address[]
  amplification: Decimal
}

type StableSwapParameters = {
  /** For metapools, coins contains only the new coin; basePool is the pool address, not its LP token. */
  basePool?: Address
  fee: Decimal
  feeMultiplier: Decimal
  /** EMA time constant in seconds, passed directly to curve-js. */
  priceOracleAveragingWindow: Decimal
  /** One entry per new coin. Omit for standard ERC20s. */
  assetTypes?: NgAssetType[]
  oracleAddresses?: Address[]
  /** No-argument function signatures, e.g. exchangeRate(). */
  oracleMethods?: string[]
}

type CryptoSwapParameters = {
  gamma: Decimal
  midFee: Decimal
  outFee: Decimal
  allowedExtraProfit: Decimal
  feeGamma: Decimal
  adjustmentStep: Decimal
  /** Half-life in seconds. TwoCrypto needs conversion; TriCrypto converts this inside curve-js. */
  movingAverageHalfTime: Decimal
  /** Prices of coins 1..n in units of coin 0. */
  initialPrices: Decimal[]
  /** TwoCrypto only; defaults to the standard or FX implementation according to poolType. */
  implementationIndex?: TwoCryptoImplementation
}

export type StableSwapCreatePoolQuery = CommonCreatePoolQuery & StableSwapParameters & { poolType: 'stableswap' }
export type CryptoSwapCreatePoolQuery = CommonCreatePoolQuery &
  CryptoSwapParameters & { poolType: 'cryptoswap' | 'fxswap' }
export type CreatePoolQuery = StableSwapCreatePoolQuery | CryptoSwapCreatePoolQuery

/** Unvalidated inputs include fields from every pool type while the form is incomplete. */
export type CreatePoolParams = FieldsOf<
  CommonCreatePoolQuery & StableSwapParameters & CryptoSwapParameters & { poolType: PoolType }
>
export type CreatePoolAvailabilityQuery = ChainQuery & { poolType?: PoolType | null }
export type CreatePoolAvailabilityParams = FieldsOf<CreatePoolAvailabilityQuery>
