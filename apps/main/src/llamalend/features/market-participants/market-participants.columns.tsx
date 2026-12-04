import { getAddress } from 'viem'
import { HealthTooltipContent } from '@/llamalend/features/market-position-details/tooltips/HealthTooltipContent'
import { LiquidationBufferTooltipContent } from '@/llamalend/features/market-position-details/tooltips/LiquidationBufferTooltipContent'
import type { MarketToken } from '@/llamalend/llama.utils'
import { TokenAmount } from '@evm-ui/shared/ui/TokenAmount'
import type { ColumnVisibilityState } from '@tanstack/react-table'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import { AddressCell } from '@ui/features/tables/AddressCell'
import { createAppColumnHelper } from '@ui/features/tables/data-table.utils'
import { t } from '@ui/lib/i18n'
import {
  type BorrowerRow,
  Health,
  LegacyHealth,
  LiquidationBuffer,
  Percentage,
  type SupplierRow,
  TokenHeader,
} from './market-participants.utils'

enum BorrowerColumnId {
  Address = 'address',
  Collateral = 'collateral',
  Loan = 'debt',
  LegacyHealth = 'legacyHealth',
  Health = 'health',
  LiquidationBuffer = 'liquidationBuffer',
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

const healthColumn = borrowerColumnHelper.accessor('health', {
  id: BorrowerColumnId.Health,
  header: t`Health`,
  cell: ({ row }) => (
    <InlineTableCell>
      <Health health={row.original.health} />
    </InlineTableCell>
  ),
  enableSorting: false,
  meta: { type: 'numeric', tooltip: { title: t`Health`, body: <HealthTooltipContent /> } },
})

const liquidationBufferColumn = borrowerColumnHelper.accessor('liquidationBuffer', {
  id: BorrowerColumnId.LiquidationBuffer,
  header: t`Liquidation buffer`,
  cell: ({ row }) => (
    <InlineTableCell sx={{ alignItems: 'end' }}>
      <LiquidationBuffer liquidationBuffer={row.original.liquidationBuffer} />
    </InlineTableCell>
  ),
  enableSorting: false,
  meta: { type: 'numeric', tooltip: { title: t`Liquidation buffer`, body: <LiquidationBufferTooltipContent /> } },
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
      borrowerColumnHelper.accessor('collateral', {
        id: BorrowerColumnId.Collateral,
        header: () => <TokenHeader label={t`Collateral`} blockchainId={blockchainId} token={collateralToken} />,
        cell: ({ row }) => (
          <InlineTableCell sx={{ alignItems: 'end' }}>
            <TokenAmount amount={row.original.collateral} amountUsd={row.original.collateralUsd} abbreviate={false} />
          </InlineTableCell>
        ),
        enableSorting: false,
        meta: { type: 'numeric' },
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
        cell: ({ getValue }) => <Percentage value={getValue()} />,
        enableSorting: false,
        meta: { type: 'numeric' },
      }),
    ])

export const getLegacyBorrowerColumns = getBorrowerColumnsWith([legacyHealthColumn])

export const getBorrowerColumns = getBorrowerColumnsWith([healthColumn, liquidationBufferColumn])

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
  [BorrowerColumnId.LiquidationBuffer]: false,
  [BorrowerColumnId.Share]: true,
}

export const mobileSupplierVisibility: ColumnVisibilityState = {
  [SupplierColumnId.Address]: true,
  [SupplierColumnId.Supply]: false,
  [SupplierColumnId.Share]: true,
}
