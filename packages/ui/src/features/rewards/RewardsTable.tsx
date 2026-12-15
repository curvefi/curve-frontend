import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Stack from '@mui/material/Stack'
import TableCell from '@mui/material/TableCell'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import { TokenInfo } from '@ui/components/TokenInfo'
import { type QueryProp } from '@ui/features/queries/util'
import { createAppColumnHelper, EXTRA_COLUMN_PADDING, useCurveTable } from '@ui/features/tables/data-table.utils'
import { DataTable } from '@ui/features/tables/DataTable'
import { QueryCell } from '@ui/features/tables/QueryCell'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

export type Reward = { token: Address; symbol: string; amount: Decimal; value: QueryProp<Decimal> }

export type ClaimAction = { onSubmit: () => void; isDisabled: boolean; isLoading: boolean }
export type RewardGroup = {
  id: string
  blockchainId: string
  rewards: Reward[]
  action: ClaimAction & { label: string }
}

const { Height, Spacing } = SizesAndSpaces

const footerCellSx = {
  height: Height.table.row.sm,
  typography: 'tableCellValueStrong',
  color: 'text.primary',
  paddingBlock: Spacing.xs,
  paddingInline: Spacing.sm,
  ...EXTRA_COLUMN_PADDING,
} as const

const columnHelper = createAppColumnHelper<RewardGroup>()
const columns = columnHelper.columns([
  columnHelper.display({
    id: 'amount',
    header: t`Amount`,
    cell: ({
      row: {
        original: { rewards, blockchainId },
      },
    }) => (
      <Stack>
        {rewards.map(reward => (
          <InlineTableCell key={reward.token}>
            <TokenInfo
              token={{ address: reward.token }}
              blockchainId={blockchainId}
              primary={formatNumber(reward.amount, { abbreviate: false })}
              secondary={reward.symbol}
              iconPosition="left"
              showChainIcon
            />
          </InlineTableCell>
        ))}
      </Stack>
    ),
  }),
  columnHelper.display({
    id: 'value',
    header: t`Value`,
    meta: { type: 'numeric' },
    cell: ({ row }) => (
      <Stack>
        {row.original.rewards.map(reward => (
          <InlineTableCell key={reward.token} sx={{ alignItems: 'end' }}>
            <QueryCell query={reward.value}>{formatNumber(reward.value.data, 'usd.notional')}</QueryCell>
          </InlineTableCell>
        ))}
      </Stack>
    ),
  }),
  columnHelper.display({
    id: 'claim',
    header: '',
    cell: ({
      row: {
        original: { action },
      },
    }) => (
      <Button
        fullWidth
        size="extraSmall"
        variant="outlined"
        color="outlined"
        aria-label={action.label}
        onClick={action.onSubmit}
        disabled={action.isDisabled}
        loading={action.isLoading}
      >
        {t`Claim`}
      </Button>
    ),
  }),
])

export const RewardsTable = ({
  rows,
  total,
  claimAll,
  children,
}: {
  rows: QueryProp<RewardGroup[]>
  total: QueryProp<Decimal>
  claimAll: ClaimAction
  children?: ReactNode
}) => {
  const table = useCurveTable({ query: rows, columns, getRowId: row => row.id })
  return (
    <Card size="small">
      <CardHeader title={t`Rewards`} />
      <DataTable
        category="detail"
        table={table}
        footerRow={
          !!rows.data?.length && (
            <>
              <TableCell sx={footerCellSx}>{t`Total value`}</TableCell>
              <TableCell align="right" sx={footerCellSx}>
                <QueryCell query={total}>{formatNumber(total.data, 'usd.notional')}</QueryCell>
              </TableCell>
              <TableCell sx={footerCellSx}>
                <Button
                  fullWidth
                  size="extraSmall"
                  color="secondary"
                  onClick={claimAll.onSubmit}
                  disabled={claimAll.isDisabled}
                  loading={claimAll.isLoading}
                >
                  {t`Claim all`}
                </Button>
              </TableCell>
            </>
          )
        }
      />
      {children}
    </Card>
  )
}
