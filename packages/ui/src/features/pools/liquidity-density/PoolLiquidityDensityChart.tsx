import type { Address } from '@primitives/address.utils'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import type { ConnectionProps } from '@ui/features/connect-wallet/ConnectWalletButton'
import type { useLiquidityPair } from '@ui/features/pools/liquidity-density/hooks/useLiquidityPair'
import type { PoolLiquidityResult } from '@ui/features/pools/liquidity-density/liquidity-density'
import { LiquidityDensityChart } from '@ui/features/pools/liquidity-density/LiquidityDensityChart'
import { valueLiquidityProfile } from '@ui/features/pools/liquidity-density/profile'
import { combineQueries, useCombinedQueries } from '@ui/features/queries/combine'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const PoolLiquidityDensityChart = ({
  isLoading,
  pairSelection: { inputSymbol, outputSymbol, selectProps },
  profile,
  oraclePrice,
  inputTokenUsdPrice,
  outputTokenUsdPrice,
  ...connection
}: ConnectionProps & {
  userAddress: Address | undefined
  isLoading: boolean
  pairSelection: ReturnType<typeof useLiquidityPair>
  profile: QueryProp<PoolLiquidityResult>
  oraclePrice: QueryProp<number>
  inputTokenUsdPrice: QueryProp<number>
  outputTokenUsdPrice: QueryProp<number>
}) => {
  const valuedProfile = useCombinedQueries([profile, inputTokenUsdPrice, outputTokenUsdPrice], valueLiquidityProfile)

  return (
    <LiquidityDensityChart
      {...connection}
      profile={valuedProfile}
      inputSymbol={inputSymbol}
      outputSymbol={outputSymbol}
      oraclePrice={combineQueries([oraclePrice, outputTokenUsdPrice], (price, usdRate) => price * usdRate)}
      centerPrice={combineQueries(
        [mapQuery(profile, p => p?.centerPrice), outputTokenUsdPrice],
        (price, usdRate) => price * usdRate,
      )}
      action={<ChartSelect {...selectProps} isLoading={isLoading} inputProps={{ 'aria-label': t`Liquidity pair` }} />}
    />
  )
}
