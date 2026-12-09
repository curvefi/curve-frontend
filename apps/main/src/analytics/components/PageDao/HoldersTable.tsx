import { useMemo, useRef, useState } from 'react'
import { PagedTable } from '@/analytics/features/tables/PagedTable'
import { TOP_HOLDERS } from '@/dao/constants'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { formatHolderName } from '@/dao/utils'
import { daoPages } from '@evm-ui/shared/routes'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import type { Address } from '@primitives/address.utils'
import { formatDate } from '@primitives/date.utils'
import { formatNumber } from '@primitives/number.utils'
import type { FilterFn, SortingState } from '@tanstack/react-table'
import { mapQuery } from '@ui/features/queries/util'
import { GridChip } from '@ui/features/tables/chips/GridChip'
import { createAppColumnHelper, type CurveTableFeatures, useCurveTable } from '@ui/features/tables/data-table.utils'
import { DataTable } from '@ui/features/tables/DataTable'
import {
  boolFilterFn,
  getRangeFilterLabel,
  multiFilterFn,
  parseRangeFilter,
  rangeFilterFn,
} from '@ui/features/tables/filters'
import { useFilters } from '@ui/features/tables/hooks/useFilters'
import { TableActiveFilterGroups } from '@ui/features/tables/TableActiveFilterGroups'
import { TableActiveFiltersBar } from '@ui/features/tables/TableActiveFiltersBar'
import { TableFilterButtonGroup } from '@ui/features/tables/TableFilterButtonGroup'
import { TableFilterItem } from '@ui/features/tables/TableFilterItem'
import { TableFilters } from '@ui/features/tables/TableFilters'
import { TableFiltersChip } from '@ui/features/tables/TableFiltersChip'
import { TableFiltersOverlay } from '@ui/features/tables/TableFiltersOverlay'
import { TableHeader } from '@ui/features/tables/TableHeader'
import { TableRangeFilter } from '@ui/features/tables/TableRangeFilter'
import { TableSortDrawer } from '@ui/features/tables/TableSortDrawer'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useIsMobile } from '@ui/hooks/useBreakpoints'
import { t } from '@ui/lib/i18n'
import { PROPOSAL_MIN_VECRV } from './queries'

const { Spacing } = SizesAndSpaces

type HolderRow = {
  rank: number
  user: string
  name: string
  type: 'protocol' | 'wallet'
  canPropose: boolean
  veCrv: number
  share: number
  locked: number
  unlockTime: number | null
  url: string
}

const HolderFilterId = { Type: 'type', CanPropose: 'canPropose', VeCrv: 'veCrv', Unlocks: 'unlockTime' } as const
type HolderFilterId = (typeof HolderFilterId)[keyof typeof HolderFilterId]

const TYPE_OPTIONS = [
  { value: '', label: t`All` },
  { value: 'protocol', label: t`Protocols` },
  { value: 'wallet', label: t`Wallets` },
] as const

const DAY_MS = 86_400_000
const UNLOCK_OPTIONS = [
  { value: '', label: t`Any time` },
  { value: '90', label: t`Within 3 months` },
  { value: '365', label: t`Within a year` },
] as const

const SORT_OPTIONS = [
  { id: 'share', label: t`% veCRV` },
  { id: 'locked', label: t`CRV locked` },
  { id: 'unlockTime', label: t`Unlock date` },
] as const

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const unlocksWithinFn: FilterFn<CurveTableFeatures, any> = (row, columnId, days?: string) => {
  const time = row.getValue<number | null>(columnId)
  return !days || (time != null && time <= Date.now() + Number(days) * DAY_MS)
}

const column = createAppColumnHelper<HolderRow>()
const numeric = { type: 'numeric' } as const

const columns = column.columns([
  column.accessor('rank', { header: '#', cell: ({ getValue }) => getValue() }),
  column.accessor('name', { header: t`Holder`, cell: ({ getValue }) => getValue(), enableSorting: false }),
  column.accessor('veCrv', {
    header: t`veCRV`,
    cell: ({ getValue }) => formatNumber(getValue(), 'token.compact'),
    meta: numeric,
    filterFn: rangeFilterFn,
  }),
  column.accessor('share', {
    header: t`% veCRV`,
    cell: ({ getValue }) => formatNumber(getValue(), 'percent.value'),
    meta: numeric,
  }),
  column.accessor('locked', {
    header: t`CRV locked`,
    cell: ({ getValue }) => formatNumber(getValue(), 'token.compact'),
    meta: numeric,
  }),
  column.accessor('unlockTime', {
    header: t`Unlocks`,
    cell: ({ getValue }) => {
      const time = getValue()
      return time ? formatDate(time) : '–'
    },
    filterFn: unlocksWithinFn,
  }),
  // hidden: filter targets, and the full address so search matches it
  column.accessor('type', { header: '', cell: () => null, filterFn: multiFilterFn, enableGlobalFilter: false }),
  column.accessor('canPropose', { header: '', cell: () => null, filterFn: boolFilterFn, enableGlobalFilter: false }),
  column.accessor('user', { header: '', cell: () => null, enableSorting: false }),
])

const HIDDEN = { type: false, canPropose: false, user: false }

/** Every veCRV holder, with the search, filters and sorting of the pool and market lists. */
export function HoldersTable() {
  const holders = useVeCrvHoldersQuery({})
  const isMobile = useIsMobile()
  const [filtersOpen, setFiltersOpen] = useState<boolean | undefined>()
  const filterChipRef = useRef<HTMLDivElement>(null)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'share', desc: true }])
  const { globalFilter, setGlobalFilter, columnFilters, columnFiltersById, setColumnFilter, resetFilters } = useFilters(
    { columns: HolderFilterId, scope: 'holders', searchKey: 'holders-search' },
  )
  const filterProps = { columnFiltersById, setColumnFilter }

  const query = useMemo(
    () =>
      mapQuery(holders, data =>
        data
          .toSorted((a, b) => Number(b.weightRatio) - Number(a.weightRatio))
          .map((h, i): HolderRow => ({
            rank: i + 1,
            user: h.user,
            name: formatHolderName(h.user),
            type: TOP_HOLDERS[h.user.toLowerCase()] ? 'protocol' : 'wallet',
            canPropose: Number(h.weight) >= PROPOSAL_MIN_VECRV,
            veCrv: Number(h.weight),
            share: Number(h.weightRatio),
            locked: Number(h.locked),
            unlockTime: h.unlockTime ?? null,
            url: daoPages.user({ userAddress: h.user as Address }),
          })),
      ),
    [holders],
  )
  const table = useCurveTable({
    columns,
    query,
    state: { globalFilter, columnFilters, sorting, columnVisibility: HIDDEN },
    initialState: { pagination: { pageIndex: 0, pageSize: 20 } },
    onSortingChange: setSorting,
    globalFilterFn: 'includesString',
    meta: { getRowHref: ({ url }: HolderRow) => url },
  })

  const canPropose = !!columnFiltersById.canPropose
  const toggleCanPropose = () => setColumnFilter(HolderFilterId.CanPropose, canPropose ? null : 'yes')
  const type = columnFiltersById.type
  const unlocks = columnFiltersById.unlockTime
  const veCrvLabel = getRangeFilterLabel(parseRangeFilter(columnFiltersById.veCrv) ?? [null, null])
  const hasActiveFilters = columnFilters.length > 0

  return (
    <Stack>
      <TableHeader title={t`veCRV holders`} onReload={holders.refetch} isLoading={holders.isFetching} />
      <PagedTable
        table={table}
        filters={
          <TableFilters
            testIdPrefix="vecrv-holders"
            disableSearchAutoFocus
            searchText={globalFilter}
            onSearch={setGlobalFilter}
            chips={
              <Grid container spacing={Spacing.sm} size={{ mobile: 12, tablet: 'auto' }}>
                <GridChip
                  label={t`Can create a proposal`}
                  selected={canPropose}
                  selectableChipSize="medium"
                  variant="ghost"
                  toggle={toggleCanPropose}
                />
              </Grid>
            }
            collapsibleFilters={{
              hasActiveFilters,
              collapsible: hasActiveFilters && (
                <TableActiveFiltersBar hasActiveFilters resetFilters={resetFilters} testId="vecrv-holders-filters">
                  <TableActiveFilterGroups
                    groups={[
                      {
                        key: 'type',
                        title: t`Type`,
                        labels: type ? [TYPE_OPTIONS.find(o => o.value === type)?.label ?? type] : null,
                        onRemove: () => setColumnFilter(HolderFilterId.Type, null),
                      },
                      {
                        key: 'veCrv',
                        title: t`veCRV`,
                        labels: veCrvLabel ? [veCrvLabel] : null,
                        onRemove: () => setColumnFilter(HolderFilterId.VeCrv, null),
                      },
                      {
                        key: 'unlocks',
                        title: t`Unlocks`,
                        labels: unlocks ? [UNLOCK_OPTIONS.find(o => o.value === unlocks)?.label ?? unlocks] : null,
                        onRemove: () => setColumnFilter(HolderFilterId.Unlocks, null),
                      },
                      {
                        key: 'canPropose',
                        title: t`Proposals`,
                        labels: canPropose ? [t`Can create a proposal`] : null,
                        onRemove: toggleCanPropose,
                      },
                    ]}
                  />
                </TableActiveFiltersBar>
              ),
            }}
            filterChip={
              <TableFiltersChip
                popoverFilterChipRef={filterChipRef}
                open={filtersOpen}
                setOpen={setFiltersOpen}
                testId="btn-open-filters-vecrv-holders"
              />
            }
            sortChip={
              isMobile && (
                <TableSortDrawer
                  buttonTestId="btn-drawer-sort-vecrv-holders"
                  drawerTestId="drawer-sort-menu-vecrv-holders"
                  onSortingChange={setSorting}
                  options={SORT_OPTIONS}
                  sortField={sorting[0]?.id ?? 'share'}
                />
              )
            }
          />
        }
      >
        <DataTable
          category="scrollable"
          table={table}
          emptyState={{
            title: t`No holders match`,
            description: t`Try adjusting your filters or search query.`,
            button: { label: t`Reset filters`, onClick: resetFilters },
          }}
          errorState={{ title: t`Could not load veCRV holders`, onReload: holders.refetch }}
        />
      </PagedTable>
      <TableFiltersOverlay
        title={t`Filter holders`}
        anchorRef={filterChipRef}
        hasActiveFilters={hasActiveFilters}
        open={filtersOpen}
        resetFilters={resetFilters}
        setOpen={setFiltersOpen}
        drawerTestId="drawer-filter-menu-vecrv-holders"
      >
        <Stack spacing={Spacing.sm} sx={{ padding: Spacing.sm }}>
          <TableFilterButtonGroup
            title={t`Holder type`}
            value={type ?? ''}
            onChange={(_, value) => setColumnFilter(HolderFilterId.Type, value || null)}
            ariaLabel={t`Filter holders by type`}
            options={TYPE_OPTIONS}
          />
          <TableFilterItem title={t`veCRV`}>
            <TableRangeFilter<HolderFilterId> id={HolderFilterId.VeCrv} defaultMin={0} min={0} {...filterProps} />
          </TableFilterItem>
          <TableFilterButtonGroup
            title={t`Unlocks`}
            value={unlocks ?? ''}
            onChange={(_, value) => setColumnFilter(HolderFilterId.Unlocks, value || null)}
            ariaLabel={t`Filter holders by unlock date`}
            options={UNLOCK_OPTIONS}
          />
        </Stack>
      </TableFiltersOverlay>
    </Stack>
  )
}
