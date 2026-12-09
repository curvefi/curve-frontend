import { useMemo, useState } from 'react'
import { evmAddressDisplay } from '@evm-ui/utils'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { Chain } from '@primitives/network.utils'
import { SearchField } from '@ui/components/SearchField'
import { mapQuery } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { GridChip } from '@ui/features/tables/chips/GridChip'
import { TableHeader } from '@ui/features/tables/TableHeader'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { type LiveKind, type LiveProduct, useLiveActivity } from '../queries/useLiveActivity.query'

const { Spacing } = SizesAndSpaces

const KINDS: { value: LiveKind; label: string }[] = [
  { value: 'swap', label: t`Swaps` },
  { value: 'borrow', label: t`Borrows` },
  { value: 'repay', label: t`Repays` },
  { value: 'liquidation', label: t`Liquidations` },
  { value: 'collateral', label: t`Collateral` },
]
const PRODUCTS: { value: LiveProduct; label: string }[] = [
  { value: 'dex', label: t`DEX` },
  { value: 'crvusd', label: t`crvUSD` },
  { value: 'lending', label: t`Lending` },
]
const MIN_VALUES = [
  { value: 10_000, label: t`Over $10K` },
  { value: 100_000, label: t`Over $100K` },
]

const toggle = <T,>(set: ReadonlySet<T>, x: T) => {
  const next = new Set(set)
  if (!next.delete(x)) next.add(x)
  return next
}

/** Latest swaps, borrows, repays and liquidations on Ethereum, newest first, with the filters of the activity tabs. */
export function LiveActivityTable() {
  const activity = useLiveActivity({})
  const [kinds, setKinds] = useState<ReadonlySet<LiveKind>>(new Set())
  const [products, setProducts] = useState<ReadonlySet<LiveProduct>>(new Set())
  const [minValue, setMinValue] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const columnVisibility = useActivityVisibility({ hasValue: true })

  const query = useMemo(
    () =>
      mapQuery(activity, rows =>
        rows
          .filter(
            x =>
              (!kinds.size || kinds.has(x.kind)) &&
              (!products.size || products.has(x.product)) &&
              (minValue == null || Math.abs(x.valueUsd ?? 0) >= minValue) &&
              (!search || `${x.where} ${x.address} ${x.txHash ?? ''}`.toLowerCase().includes(search.toLowerCase())),
          )
          .map(x => ({ ...x, action: { ...x.action, label: `${x.action.label} · ${x.where}` } })),
      ),
    [activity, kinds, products, minValue, search],
  )
  const table = useActivityTable({
    meta: { chainId: Chain.Ethereum, blockchainId: 'ethereum', addressDisplay: evmAddressDisplay },
    query,
    state: { columnVisibility },
    initialState: { pagination: { pageIndex: 0, pageSize: 20 } },
  })

  return (
    <Stack>
      <TableHeader title={t`Live activity on Ethereum`} onReload={activity.refetch} isLoading={activity.isFetching} />
      <Stack sx={{ gap: Spacing.sm, paddingBlock: Spacing.sm }}>
        <SearchField
          value={search}
          onSearch={setSearch}
          placeholder={t`Search pool, market or address`}
          disableAutoFocus
        />
        <Grid container spacing={Spacing.sm}>
          {KINDS.map(({ value, label }) => (
            <GridChip
              key={value}
              label={label}
              selected={kinds.has(value)}
              toggle={() => setKinds(prev => toggle(prev, value))}
              selectableChipSize="small"
              variant="ghost"
            />
          ))}
          {PRODUCTS.map(({ value, label }) => (
            <GridChip
              key={value}
              label={label}
              selected={products.has(value)}
              toggle={() => setProducts(prev => toggle(prev, value))}
              selectableChipSize="small"
              variant="ghost"
            />
          ))}
          {MIN_VALUES.map(({ value, label }) => (
            <GridChip
              key={value}
              label={label}
              selected={minValue === value}
              toggle={() => setMinValue(prev => (prev === value ? null : value))}
              selectableChipSize="small"
              variant="ghost"
            />
          ))}
        </Grid>
      </Stack>
      <ActivityTable
        table={table}
        emptyState={{ title: t`No activity matches these filters` }}
        errorState={{ title: t`Could not load live activity` }}
      />
    </Stack>
  )
}
