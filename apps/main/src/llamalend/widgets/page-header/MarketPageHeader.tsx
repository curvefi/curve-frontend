import { useConnection } from 'wagmi'
import { useMarketContext } from '@/llamalend/features/market-context'
import { invalidateAllUserMarketDetails } from '@/llamalend/queries/user/invalidation'
import { llamalendRoutes } from '@evm-ui/shared/routes'
import { MarketType } from '@evm-ui/types/market'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import { maybe } from '@primitives/objects.utils'
import { Badge } from '@ui/components/Badge'
import { MarketIcon } from '@ui/components/MarketIcon'
import { PageHeader } from '@ui/components/PageHeader'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ChainIcon } from '@ui/icons/ChainIcon'
import { ReloadIcon } from '@ui/icons/ReloadIcon'
import { IS_DEVELOPMENT } from '@ui/lib/env'
import { t } from '@ui/lib/i18n'
import { usePageHeader } from './hooks/usePageHeader'
import { MetricsRow } from './MetricsRow'

const { Spacing } = SizesAndSpaces

export const MarketPageHeader = () => {
  const { address: userAddress } = useConnection()
  const {
    chainId,
    blockchainId,
    marketId,
    marketType,
    marketQuery,
    apiMarket,
    tokens: marketTokens,
  } = useMarketContext()
  const { borrowRate, supplyRate, availableLiquidity } = usePageHeader()
  const tokens = q({
    ...fallbackQ(marketQuery, apiMarket),
    data: marketTokens.collateralToken ? marketTokens : undefined,
  })

  return (
    <Stack>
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

            {IS_DEVELOPMENT && marketId && userAddress && (
              <IconButton
                size="extraSmall"
                onClick={() => void invalidateAllUserMarketDetails({ chainId, marketId, userAddress, blockchainId })}
              >
                <ReloadIcon />
              </IconButton>
            )}
          </>
        }
      />

      <MetricsRow
        borrowRate={borrowRate}
        supplyRate={supplyRate}
        availableLiquidity={availableLiquidity}
        marketType={marketType}
        collateral={tokens.data?.collateralToken}
        borrowToken={tokens.data?.borrowToken}
      />
    </Stack>
  )
}
