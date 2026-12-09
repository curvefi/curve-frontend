import Box from '@mui/material/Box'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import type { ColumnVisibilityState } from '@tanstack/react-table'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import { TokenCell } from '@ui/components/TokenCell'
import { TokenInfo } from '@ui/components/TokenInfo'
import { Tooltip } from '@ui/components/Tooltip'
import { DISABLED_Q, mapQuery } from '@ui/features/queries/util'
import { createAppColumnHelper } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import type { YieldBreakdownRow } from '../types'
import { YieldBreakdownColumnId } from './columns.enum'

const columnHelper = createAppColumnHelper<YieldBreakdownRow>()

const headers = {
  [YieldBreakdownColumnId.Source]: t`Source`,
  [YieldBreakdownColumnId.Price]: t`Price`,
  [YieldBreakdownColumnId.Rate]: t`APR`,
} as const

export const YIELD_BREAKDOWN_MOBILE_COLUMN_VISIBILITY = {
  [YieldBreakdownColumnId.Source]: true,
  [YieldBreakdownColumnId.Price]: false,
  [YieldBreakdownColumnId.Rate]: true,
} satisfies ColumnVisibilityState

export const YIELD_BREAKDOWN_COLUMNS = columnHelper.columns([
  columnHelper.accessor('source', {
    id: YieldBreakdownColumnId.Source,
    header: headers[YieldBreakdownColumnId.Source],
    cell: ({ getValue, row }) => (
      <TokenCell
        source={getValue()}
        address={row.original.address}
        displayAddress={row.original.displayAddress}
        explorerUrl={row.original.explorerUrl}
      />
    ),
    enableSorting: false,
  }),
  columnHelper.accessor('price', {
    id: YieldBreakdownColumnId.Price,
    header: headers[YieldBreakdownColumnId.Price],
    cell: ({ getValue }) => (
      <InlineTableCell sx={{ alignItems: 'end' }}>
        <TokenInfo
          iconPosition="right"
          primary={mapQuery(getValue() ?? DISABLED_Q, price => formatNumber(price, 'usd.precise'))}
        />
      </InlineTableCell>
    ),
    enableSorting: false,
    meta: { type: 'numeric' },
  }),
  columnHelper.accessor('rate', {
    id: YieldBreakdownColumnId.Rate,
    header: headers[YieldBreakdownColumnId.Rate],
    cell: ({ getValue, row }) => (
      <InlineTableCell sx={{ alignItems: 'end' }}>
        <Tooltip
          mobileDrawer
          {...row.original.rateTooltip}
          title={row.original.rateTooltip?.title ?? null}
          placement="top"
        >
          {/** Needed for tooltip to work for whatever reason */}
          <Box data-testid="yield-rate-tooltip-trigger">
            <TokenInfo
              iconPosition="right"
              primary={formatNumber(getValue(), 'percent.rate')}
              secondary={maybe(row.original.maxBoostRate, value => t`Max boost ${formatNumber(value, 'percent.rate')}`)}
            />
          </Box>
        </Tooltip>
      </InlineTableCell>
    ),
    enableSorting: false,
    meta: { type: 'numeric' },
  }),
])
