import type { LlamaMarketsTableResult } from '@/llamalend/queries/market-list/llama-market-stats'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { lendPages } from '@evm-ui/shared/routes'
import { MarketRateType } from '@evm-ui/types/market'
import Stack from '@mui/material/Stack'
import type { Address } from '@primitives/address.utils'
import { fromEntries, maybe, recordValues } from '@primitives/objects.utils'
import { PositionState } from '@ui/features/position/PositionState'
import { mapQuery, QueryProp } from '@ui/features/queries/util'
import { TableHeader } from '@ui/features/tables/TableHeader'
import { t } from '@ui/lib/i18n'
import { borderStyle, directChildrenAfterFirst } from '@ui/lib/mui'
import { UserPositionsMarketRateTable } from './UserPositionsMarketRateTable'
import { UserPositionSummary } from './UserPositionsSummary'

type UserPositionsTableProps = {
  userAddress: Address
  onReload: () => Promise<unknown>
  tableQuery: QueryProp<LlamaMarketsTableResult>
}

const buildVaultUrl = (market: LlamaMarket) =>
  lendPages.vault({ blockchainId: market.blockchainId, marketId: market.controllerAddress })

export const UserPositionsTables = ({
  userAddress,
  onReload,
  tableQuery,
  tableQuery: { data: queryData, isLoading, error },
}: UserPositionsTableProps) => {
  // Tracks whether the user has any positions for each market rate type.
  const hasUserPositions = maybe(queryData, ({ userHasPositions }) =>
    fromEntries(
      recordValues(MarketRateType).map(rateType => [
        rateType,
        recordValues(userHasPositions ?? {}).some(marketHasPositions => marketHasPositions[rateType]),
      ]),
    ),
  )

  return (
    <Stack>
      <TableHeader title={t`Your Positions`} onReload={onReload} isLoading={isLoading} />
      <Stack sx={directChildrenAfterFirst({ borderTop: borderStyle })}>
        <PositionState
          hasPosition={mapQuery(tableQuery, () =>
            maybe(hasUserPositions, positions => Object.values(positions).some(Boolean)),
          )}
          wallet={{ address: userAddress }}
          onReload={onReload}
          emptyState={{ description: t`Borrow with LLAMMA to stay exposed and lend assets to earn yield.` }}
        >
          <UserPositionSummary markets={queryData?.markets} selectedChains={undefined} />
          {[hasUserPositions?.[MarketRateType.Borrow], error].some(Boolean) && (
            <UserPositionsMarketRateTable
              tableQuery={mapQuery(tableQuery, ({ markets }) =>
                markets.filter(market => market.userHasPositions?.[MarketRateType.Borrow]),
              )}
              marketRateType={MarketRateType.Borrow}
              onReload={onReload}
            />
          )}
          {[hasUserPositions?.[MarketRateType.Supply], error].some(Boolean) && (
            <UserPositionsMarketRateTable
              tableQuery={mapQuery(tableQuery, ({ markets }) =>
                markets
                  .filter(market => market.userHasPositions?.[MarketRateType.Supply])
                  // For supply positions, navigate to vault page instead of borrow page
                  .map(market => ({ ...market, url: buildVaultUrl(market) })),
              )}
              marketRateType={MarketRateType.Supply}
              onReload={onReload}
            />
          )}
        </PositionState>
      </Stack>
    </Stack>
  )
}
