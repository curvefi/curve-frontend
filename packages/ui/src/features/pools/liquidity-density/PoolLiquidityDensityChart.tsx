import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import type { Address } from '@primitives/address.utils'
import { maybe } from '@primitives/objects.utils'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import type { ConnectionProps } from '@ui/features/connect-wallet/ConnectWalletButton'
import { useLiquidityPair } from '@ui/features/pools/liquidity-density/hooks/useLiquidityPair'
import type { PoolLiquidityResult } from '@ui/features/pools/liquidity-density/liquidity-density'
import { LiquidityDensityChart } from '@ui/features/pools/liquidity-density/LiquidityDensityChart'
import { valueLiquidityProfile } from '@ui/features/pools/liquidity-density/profile'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'
import { combineQueries, useCombinedQueries } from '@ui/features/queries/combine'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { ArrowsHorizontalIcon } from '@ui/icons/ArrowsHorizontalIcon'
import { t } from '@ui/lib/i18n'

export const PoolLiquidityDensityChart = ({
  coins,
  pair,
  setPair,
  isLoading,
  profile,
  oraclePrice,
  inputTokenUsdPrice,
  outputTokenUsdPrice,
  ...connection
}: ConnectionProps & {
  userAddress: Address | undefined
  coins: string[] | undefined
  pair: LiquidityPair
  setPair: (pair: LiquidityPair) => void
  isLoading: boolean
  profile: QueryProp<PoolLiquidityResult>
  oraclePrice: QueryProp<number>
  inputTokenUsdPrice: QueryProp<number>
  outputTokenUsdPrice: QueryProp<number>
}) => {
  const { pairs, inputSymbol, outputSymbol } = useLiquidityPair(coins, pair)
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
      action={
        coins?.length === 2 ? (
          <>
            <Typography variant="bodySBold">{`${inputSymbol} / ${outputSymbol}`}</Typography>
            <IconButton
              color="ghost"
              size="extraSmall"
              aria-label={t`Swap display`}
              disabled={isLoading}
              onClick={() => setPair([pair[1], pair[0]])}
            >
              <ArrowsHorizontalIcon />
            </IconButton>
          </>
        ) : (
          <ChartSelect
            options={pairs.map(({ key, inputSymbol, outputSymbol }) => ({
              value: key,
              label: `${inputSymbol} / ${outputSymbol}`,
            }))}
            activeOption={pairs.find(({ key }) => key === pair.join(':'))?.key}
            setActiveOption={key =>
              maybe(
                pairs.find(p => p.key === key),
                p => setPair(p.pair),
              )
            }
            isLoading={isLoading}
            inputProps={{ 'aria-label': t`Liquidity pair` }}
          />
        )
      }
    />
  )
}
