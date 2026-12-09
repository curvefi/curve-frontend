import { type ReactNode, useMemo, useState } from 'react'
import { evmAddressDisplay } from '@evm-ui/utils'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { Chain } from '@primitives/network.utils'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { mapQuery } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { useActivityTable } from '@ui/features/tables/activity-table/hooks/useActivityTable'
import { useActivityVisibility } from '@ui/features/tables/activity-table/hooks/useActivityVisibility'
import { GridChip } from '@ui/features/tables/chips/GridChip'
import { TableFilters } from '@ui/features/tables/TableFilters'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { type LiveKind, type LiveProduct, useLiveActivity } from '../queries/useLiveActivity.query'

const { Spacing } = SizesAndSpaces

const PRODUCTS: { value: LiveProduct; label: string }[] = [
  { value: 'dex', label: t`DEX` },
  { value: 'crvusd', label: t`crvUSD` },
  { value: 'lending', label: t`Lending` },
]
const MIN_VALUES = [
  { value: 10_000, label: t`Over $10K` },
  { value: 100_000, label: t`Over $100K` },
]

type Filters = {
  search: string
  setSearch: (x: string) => void
  products: ReadonlySet<LiveProduct>
  toggleProduct: (x: LiveProduct) => void
  minValue: number | null
  toggleMinValue: (x: number) => void
}

const toggled = <T,>(set: ReadonlySet<T>, x: T) => {
  const next = new Set(set)
  if (!next.delete(x)) next.add(x)
  return next
}

/** One tab: the shared search and chips, then the activity table the market and pool pages use. */
const LiveActivityTab = ({ kinds, filters }: { kinds: LiveKind[] | null; filters: Filters }) => {
  const { search, setSearch, products, toggleProduct, minValue, toggleMinValue } = filters
  const activity = useLiveActivity({})
  const columnVisibility = useActivityVisibility({ hasValue: true })
  const query = useMemo(
    () =>
      mapQuery(activity, rows =>
        rows
          .filter(
            x =>
              (!kinds || kinds.includes(x.kind)) &&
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
    <>
      <TableFilters
        testIdPrefix="live-activity"
        disableSearchAutoFocus
        searchText={search}
        onSearch={setSearch}
        chips={
          <Grid container spacing={Spacing.sm} size={{ mobile: 12, tablet: 'auto' }}>
            {PRODUCTS.map(({ value, label }) => (
              <GridChip
                key={value}
                label={label}
                selected={products.has(value)}
                toggle={() => toggleProduct(value)}
                selectableChipSize="medium"
                variant="ghost"
              />
            ))}
            {MIN_VALUES.map(({ value, label }) => (
              <GridChip
                key={value}
                label={label}
                selected={minValue === value}
                toggle={() => toggleMinValue(value)}
                selectableChipSize="medium"
                variant="ghost"
              />
            ))}
          </Grid>
        }
      />
      <ActivityTable
        table={table}
        emptyState={{ title: t`No activity matches these filters.` }}
        errorState={{ title: t`Could not load activity.` }}
      />
    </>
  )
}

type TabParams = { filters: Filters }
const tab = (value: string, label: string, kinds: LiveKind[] | null) => ({
  value,
  label,
  component: ({ filters }: TabParams) => <LiveActivityTab kinds={kinds} filters={filters} />,
})
const MENU = [
  tab('all', t`All activity`, null),
  tab('swaps', t`Swaps`, ['swap']),
  tab('borrows', t`Borrows`, ['borrow', 'collateral']),
  tab('repays', t`Repays`, ['repay']),
  tab('liquidations', t`Liquidations`, ['liquidation']),
]

const ContentWrapper = ({ children }: { children: ReactNode }) => (
  <Stack sx={{ backgroundColor: t => t.design.Layer[1].Fill }}>{children}</Stack>
)

/** Latest swaps, borrows, repays and liquidations on Ethereum, laid out like the market page's activity tabs. */
export function LiveActivityTable() {
  const [search, setSearch] = useState('')
  const [products, setProducts] = useState<ReadonlySet<LiveProduct>>(new Set())
  const [minValue, setMinValue] = useState<number | null>(null)
  const params = useMemo(
    () => ({
      filters: {
        search,
        setSearch,
        products,
        toggleProduct: (x: LiveProduct) => setProducts(prev => toggled(prev, x)),
        minValue,
        toggleMinValue: (x: number) => setMinValue(prev => (prev === x ? null : x)),
      },
    }),
    [search, products, minValue],
  )
  return (
    <Stack data-testid="live-activity">
      <Tabs menu={MENU} params={params} variant="contained" ContentWrapper={ContentWrapper} />
    </Stack>
  )
}
