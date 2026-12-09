import { useConnection } from 'wagmi'
import { useMarketContext } from '@/llamalend/features/market-context'
import { invalidateAllUserMarketDetails } from '@/llamalend/queries/user/invalidation'
import { useNewLlamaMarketDetailPage } from '@evm-ui/hooks/useFeatureFlags'
import { llamalendRoutes } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import { maybe } from '@primitives/objects.utils'
import { Badge } from '@ui/components/Badge'
import { MarketIcon } from '@ui/components/MarketIcon'
import { PageHeader } from '@ui/components/PageHeader'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { WithWrapper } from '@ui/components/WithWrapper'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ChainIcon } from '@ui/icons/ChainIcon'
import { ReloadIcon } from '@ui/icons/ReloadIcon'
import { IS_DEVELOPMENT } from '@ui/lib/env'
import { t } from '@ui/lib/i18n'
import { usePageHeader } from './hooks/usePageHeader'
import { LegacyMetricsRow } from './LegacyMetricsRow'
import { MetricsRow } from './MetricsRow'

const { Spacing } = SizesAndSpaces

export const MarketPageHeader = () => {
  const { address: userAddress } = useConnection()
  const {
    chainId,
    blockchainId,
    marketId,
    controllerAddress,
    marketType,
    marketQuery,
    apiMarket,
    tokens: marketTokens,
  } = useMarketContext()
  const { borrowRate, supplyRate, availableLiquidity } = usePageHeader()
  const isNewLlamaMarketDetailPage = useNewLlamaMarketDetailPage()
  const tokens = q({
    ...fallbackQ(marketQuery, apiMarket),
    data: marketTokens.collateralToken ? marketTokens : undefined,
  })

  const MetricComponent = isNewLlamaMarketDetailPage ? MetricsRow : LegacyMetricsRow
  const metrics = (
    <MetricComponent
      borrowRate={borrowRate}
      supplyRate={supplyRate}
      availableLiquidity={availableLiquidity}
      marketType={marketType}
      collateral={tokens.data?.collateralToken}
      borrowToken={tokens.data?.borrowToken}
    />
  )

  return (
    <WithWrapper shouldWrap={isNewLlamaMarketDetailPage} Wrapper={Stack}>
      <PageHeader
        backHref={llamalendRoutes.markets({ blockchainId })}
        title={mapQuery(
          tokens,
          ({ collateralToken, borrowToken }) => `${collateralToken.symbol} • ${borrowToken.symbol}`,
        )}
        subtitle={mapQuery(
          tokens,
          ({ collateralToken, borrowToken }) =>
            t`Use ${collateralToken.symbol} to borrow ${marketType === MarketType.Mint ? t`and mint ` : ''}${borrowToken.symbol}`,
        )}
        disableUpperCase
        icon={
          <WithSkeleton loading={tokens.isLoading} category="header.tokenIcon">
            {maybe(tokens.data, ({ collateralToken, borrowToken }) => (
              <MarketIcon
                blockchainId={blockchainId}
                collateralToken={collateralToken}
                borrowToken={borrowToken}
                size="xxl"
              />
            ))}
          </WithSkeleton>
        }
        titleItems={
          <>
            <WithSkeleton loading={tokens.isLoading}>
              <Stack direction="row" sx={{ gap: Spacing.xs, alignItems: 'center' }}>
                <ChainIcon blockchainId={blockchainId} />
                <Badge size="extraSmall" label={t`${marketType}`} />
              </Stack>
            </WithSkeleton>

            {IS_DEVELOPMENT && marketId && controllerAddress && userAddress && (
              <IconButton
                size="extraSmall"
                onClick={() =>
                  void invalidateAllUserMarketDetails({
                    chainId,
                    marketId,
                    userAddress,
                    blockchainId,
                    contractAddress: controllerAddress,
                  })
                }
              >
                <ReloadIcon />
              </IconButton>
            )}
          </>
        }
        {...(!isNewLlamaMarketDetailPage && { rightItems: metrics })}
      />
      {isNewLlamaMarketDetailPage && metrics}
    </WithWrapper>
  )
}
