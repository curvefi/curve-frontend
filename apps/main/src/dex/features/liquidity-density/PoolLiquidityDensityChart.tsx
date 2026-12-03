import type { Address } from '@primitives/address.utils'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import type { ConnectionProps } from '@ui/features/connect-wallet/ConnectWalletButton'
import { LiquidityDensityChart } from '@ui/features/pools/liquidity-density/LiquidityDensityChart'
import { valueLiquidityProfile } from '@ui/features/pools/liquidity-density/profile'
import { combineQueries, useCombinedQueries } from '@ui/features/queries/combine'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import type { useLiquidityPair } from './hooks/useLiquidityPair'
import type { PoolLiquidityResult } from './liquidity-density'

export const PoolLiquidityDensityChart = ({
  coins,
  pairSelection: { inputSymbol, outputSymbol, selectProps },
  profile,
  oraclePrice,
  inputTokenUsdPrice,
  outputTokenUsdPrice,
  ...connection
}: ConnectionProps & {
  userAddress: Address | undefined
  coins: QueryProp<string[]>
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
      profile={combineQueries([coins, valuedProfile], (_coins, profile) => profile)}
      inputSymbol={inputSymbol}
      outputSymbol={outputSymbol}
      oraclePrice={combineQueries([oraclePrice, outputTokenUsdPrice], (price, usdRate) => price * usdRate)}
      centerPrice={combineQueries(
        [mapQuery(profile, p => p?.centerPrice), outputTokenUsdPrice],
        (price, usdRate) => price * usdRate,
      )}
      action={
        <ChartSelect {...selectProps} isLoading={coins.isLoading} inputProps={{ 'aria-label': t`Liquidity pair` }} />
      }
    />
  )
}
