import { getAddress } from 'viem'
import type { MarketToken } from '@/llamalend/llama.utils'
import { HealthDefinition, HealthDescription } from '@/llamalend/tooltips/HealthTooltip'
import {
  LiquidationBufferDefinition,
  LiquidationBufferDescription,
} from '@/llamalend/tooltips/LiquidationBufferTooltip'
import { TokenAmount } from '@evm-ui/shared/ui/TokenAmount'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import { maybe } from '@primitives/objects.utils'
import type { ColumnVisibilityState } from '@tanstack/react-table'
import { CircularProgress } from '@ui/components/CircularProgress'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import { Tooltip } from '@ui/components/Tooltip'
import { TooltipWrapper } from '@ui/components/TooltipComponents'
import { AddressCell } from '@ui/features/tables/AddressCell'
import { createAppColumnHelper } from '@ui/features/tables/data-table.utils'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import {
  BorrowerCollateralDescription,
  BorrowerCollateralTooltip,
  type BorrowerRow,
  HealthAndBuffer,
  LegacyHealth,
  Percentage,
  type SupplierRow,
  TokenHeader,
} from './market-participants.utils'

const { Spacing } = SizesAndSpaces

enum BorrowerColumnId {
  Address = 'address',
  Collateral = 'collateral',
  Loan = 'debt',
  LegacyHealth = 'legacyHealth',
  Health = 'health',
  Share = 'percentOfTotalDebt',
}

enum SupplierColumnId {
  Address = 'address',
  Supply = 'assets',
  Share = 'percentOfTotalShares',
}

const borrowerColumnHelper = createAppColumnHelper<BorrowerRow>()
const supplierColumnHelper = createAppColumnHelper<SupplierRow>()

type BorrowerColumns = Parameters<typeof borrowerColumnHelper.columns>[0]

const legacyHealthColumn = borrowerColumnHelper.accessor('legacyHealth', {
  id: BorrowerColumnId.LegacyHealth,
  header: t`Health`,
  cell: ({ row }) => (
    <InlineTableCell sx={{ alignItems: 'end' }}>
      <LegacyHealth legacyHealth={row.original.legacyHealth} />
    </InlineTableCell>
  ),
  enableSorting: false,
  meta: { type: 'numeric' },
})

const HEALTH_AND_BUFFER_TITLE = t`Health & buffer`

const COLLATERAL_TITLE = t`Collateral`

const healthColumn = borrowerColumnHelper.accessor('health', {
  id: BorrowerColumnId.Health,
  header: HEALTH_AND_BUFFER_TITLE,
  cell: ({ row }) => (
    <InlineTableCell sx={{ alignItems: 'end' }}>
      <Tooltip
        title={HEALTH_AND_BUFFER_TITLE}
        body={
          <TooltipWrapper>
            <HealthDescription />
            <LiquidationBufferDescription />
          </TooltipWrapper>
        }
        placement="top"
      >
        <Box>
          <HealthAndBuffer health={row.original.health} liquidationBuffer={row.original.liquidationBuffer} />
        </Box>
      </Tooltip>
    </InlineTableCell>
  ),
  enableSorting: false,
  meta: {
    type: 'numeric',
    tooltip: {
      title: HEALTH_AND_BUFFER_TITLE,
      body: (
        <TooltipWrapper>
          <HealthDefinition />
          <LiquidationBufferDefinition />
        </TooltipWrapper>
      ),
    },
  },
})

const getBorrowerColumnsWith =
  (healthColumns: BorrowerColumns) =>
  (
    blockchainId: BorrowerRow['blockchainId'],
    collateralToken: MarketToken | undefined,
    borrowToken: MarketToken | undefined,
  ) =>
    borrowerColumnHelper.columns([
      borrowerColumnHelper.accessor('address', {
        id: BorrowerColumnId.Address,
        header: t`Borrower`,
        cell: ({ row }) => (
          <AddressCell
            formatAddress={getAddress}
            address={row.original.address}
            explorerUrl={row.original.explorerUrl}
          />
        ),
        enableSorting: false,
      }),
      borrowerColumnHelper.accessor('totalCollateral', {
        id: BorrowerColumnId.Collateral,
        header: () => <TokenHeader label={COLLATERAL_TITLE} blockchainId={blockchainId} token={collateralToken} />,
        cell: ({ row }) => (
          <InlineTableCell sx={{ alignItems: 'end' }}>
            <TokenAmount
              amount={row.original.totalCollateral}
              amountUsd={row.original.totalCollateralUsd}
              abbreviate={false}
              tooltipTitle={COLLATERAL_TITLE}
              tooltipBody={<BorrowerCollateralTooltip {...row.original} />}
            />
          </InlineTableCell>
        ),
        enableSorting: false,
        meta: {
          type: 'numeric',
          tooltip: {
            title: COLLATERAL_TITLE,
            body: (
              <TooltipWrapper>
                <BorrowerCollateralDescription />
              </TooltipWrapper>
            ),
          },
        },
      }),
      borrowerColumnHelper.accessor('debt', {
        id: BorrowerColumnId.Loan,
        header: () => <TokenHeader label={t`Loan`} blockchainId={blockchainId} token={borrowToken} />,
        cell: ({ row }) => (
          <InlineTableCell sx={{ alignItems: 'end' }}>
            <TokenAmount amount={row.original.debt} amountUsd={row.original.debtUsd} abbreviate={false} />
          </InlineTableCell>
        ),
        enableSorting: false,
        meta: { type: 'numeric' },
      }),
      ...healthColumns,
      borrowerColumnHelper.accessor('percentOfTotalDebt', {
        id: BorrowerColumnId.Share,
        header: t`Borrow Share`,
        cell: ({ getValue }) => (
          <Stack direction="row" sx={{ gap: Spacing.xs, alignItems: 'center', justifyContent: 'end' }}>
            <Percentage value={getValue()} />
            {maybe(getValue(), percent => (
              <CircularProgress percent={percent} size="medium" />
            ))}
          </Stack>
        ),
        enableSorting: false,
        meta: { type: 'numeric' },
      }),
    ])

export const getLegacyBorrowerColumns = getBorrowerColumnsWith([legacyHealthColumn])

export const getBorrowerColumns = getBorrowerColumnsWith([healthColumn])

export const getSupplierColumns = (blockchainId: SupplierRow['blockchainId'], borrowToken: MarketToken | undefined) =>
  supplierColumnHelper.columns([
    supplierColumnHelper.accessor('address', {
      id: SupplierColumnId.Address,
      header: t`Supplier`,
      cell: ({ row }) => (
        <AddressCell formatAddress={getAddress} address={row.original.address} explorerUrl={row.original.explorerUrl} />
      ),
      enableSorting: false,
    }),
    supplierColumnHelper.accessor('assets', {
      id: SupplierColumnId.Supply,
      header: () => <TokenHeader label={t`Supply`} blockchainId={blockchainId} token={borrowToken} />,
      cell: ({ row }) => (
        <InlineTableCell sx={{ alignItems: 'end' }}>
          <TokenAmount amount={row.original.assets} amountUsd={row.original.assetsUsd} abbreviate={false} />
        </InlineTableCell>
      ),
      enableSorting: false,
      meta: { type: 'numeric' },
    }),
    supplierColumnHelper.accessor('percentOfTotalShares', {
      id: SupplierColumnId.Share,
      header: t`Supply Share`,
      cell: ({ getValue }) => <Percentage value={getValue()} />,
      enableSorting: false,
      meta: { type: 'numeric' },
    }),
  ])

export const mobileBorrowerVisibility: ColumnVisibilityState = {
  [BorrowerColumnId.Address]: true,
  [BorrowerColumnId.Collateral]: false,
  [BorrowerColumnId.Loan]: false,
  [BorrowerColumnId.LegacyHealth]: false,
  [BorrowerColumnId.Health]: false,
  [BorrowerColumnId.Share]: true,
}

export const mobileSupplierVisibility: ColumnVisibilityState = {
  [SupplierColumnId.Address]: true,
  [SupplierColumnId.Supply]: false,
  [SupplierColumnId.Share]: true,
}
