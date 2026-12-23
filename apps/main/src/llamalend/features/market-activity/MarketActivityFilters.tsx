import { useRef, useState } from 'react'
import Stack from '@mui/material/Stack'
import { TableActiveFilterChip } from '@ui/features/tables/TableActiveFilterChip'
import { TableActiveFiltersBar } from '@ui/features/tables/TableActiveFiltersBar'
import { TableFilterButtonGroup } from '@ui/features/tables/TableFilterButtonGroup'
import { TableFilters } from '@ui/features/tables/TableFilters'
import { TableFiltersChip } from '@ui/features/tables/TableFiltersChip'
import { TableFiltersOverlay } from '@ui/features/tables/TableFiltersOverlay'
import { TableSelectedFilterChips } from '@ui/features/tables/TableSelectedFilterChips'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import type { useMarketActivity } from './hooks/useMarketActivity'

const { Spacing } = SizesAndSpaces

type Filters = ReturnType<typeof useMarketActivity>['filters']

export const MarketActivityFilters = ({ kind, options, onKindChange, searchText, onSearch }: Filters) => {
  const [open, setOpen] = useState<boolean>()
  const filterChipRef = useRef<HTMLDivElement>(null)
  const activeType = options.find(({ value }) => value === kind)
  const hasActiveFilters = !!activeType
  const resetFilters = () => onKindChange(undefined)
  const typeTitle = t`Activity type`

  return (
    <>
      <TableFilters
        testIdPrefix="market-activity"
        searchText={searchText}
        searchPlaceholder={t`Search by address or transaction hash`}
        onSearch={onSearch}
        fullWidthSearch
        disableSearchAutoFocus
        collapsibleFilters={{
          hasActiveFilters,
          collapsible: activeType && (
            <TableActiveFiltersBar
              hasActiveFilters={hasActiveFilters}
              resetFilters={resetFilters}
              testId="market-activity-filters-collapsible"
            >
              <TableSelectedFilterChips title={typeTitle}>
                <TableActiveFilterChip label={activeType.label} toggle={resetFilters} />
              </TableSelectedFilterChips>
            </TableActiveFiltersBar>
          ),
        }}
        filterChip={
          <TableFiltersChip
            popoverFilterChipRef={filterChipRef}
            open={open}
            setOpen={setOpen}
            testId="btn-open-filters-market-activity"
          />
        }
      />
      <TableFiltersOverlay
        anchorRef={filterChipRef}
        drawerTestId="drawer-filter-menu-market-activity"
        hasActiveFilters={hasActiveFilters}
        open={open}
        resetFilters={resetFilters}
        setOpen={setOpen}
        title={t`Filter market activity`}
      >
        <Stack
          sx={{
            padding: Spacing.sm,
            '& .MuiToggleButtonGroup-root': { flexWrap: 'wrap' },
            '& .MuiToggleButton-root': { flexBasis: 'auto' },
          }}
        >
          <TableFilterButtonGroup
            title={typeTitle}
            value={kind ?? ''}
            onChange={(_, value) => onKindChange(value || undefined)}
            ariaLabel={t`Activity type filter`}
            options={[{ value: '', label: t`All` }, ...options]}
            testIdSuffix="market-activity-type"
          />
        </Stack>
      </TableFiltersOverlay>
    </>
  )
}
