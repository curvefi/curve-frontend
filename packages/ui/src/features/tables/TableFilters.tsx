import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useIsMobile } from '@ui/hooks/useBreakpoints'
import { TableSearchField } from './TableSearchField'

const { Spacing } = SizesAndSpaces

/**
 * A component that wraps a table and provides a title, subtitle, and filter controls.
 */
export const TableFilters = ({
  testIdPrefix,
  collapsibleFilters,
  chips,
  chipsPlacement,
  filterChip,
  sortChip,
  searchText,
  searchPlaceholder,
  fullWidthSearch,
  disableSearchAutoFocus,
  onSearch,
}: {
  testIdPrefix: string
  // collapsible bar that displays the active filters
  collapsibleFilters?: { collapsible: ReactNode; hasActiveFilters?: boolean | undefined }
  chips?: ReactNode
  chipsPlacement?: 'row' | 'toolbar'
  filterChip?: ReactNode // buttons responsible for filtering
  sortChip?: ReactNode // buttons responsible for sorting
  searchText: string // text to search for, only used for mobile
  searchPlaceholder?: string
  /** Search isn't full width by default, but it looks better if the table is a smaller component inside a bigger page (unlike pools and markets tables) */
  fullWidthSearch?: boolean
  disableSearchAutoFocus?: boolean
  onSearch: (value: string) => void
}) => {
  // search is here because we remove the table title when searching on mobile
  const isMobile = useIsMobile()
  const placement = chipsPlacement ?? (isMobile ? null : 'row')
  const { collapsible, hasActiveFilters } = collapsibleFilters ?? {}

  return (
    <Stack sx={{ backgroundColor: t => t.design.Layer[1].Fill }}>
      <Grid
        container
        spacing={Spacing.lg}
        sx={{ padding: Spacing.sm, justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Grid
          size={{ mobile: 12, tablet: fullWidthSearch ? 12 : 7 }}
          sx={{
            display: 'flex',
            // overlap adjacent component to avoid duplicate border width
            '& > .tableControl + .tableControl': { marginLeft: '-1px' },
          }}
        >
          {/* Box wrapper needed for applying style */}
          {filterChip && <Box className="tableControl">{filterChip}</Box>}
          <Box className="tableControl" sx={{ flex: 1, minWidth: 0 }}>
            <TableSearchField
              value={searchText}
              placeholder={searchPlaceholder}
              onChange={onSearch}
              testId={testIdPrefix}
              disableAutoFocus={disableSearchAutoFocus}
            />
          </Box>
          {sortChip && <Box className="tableControl">{sortChip}</Box>}
          {placement === 'toolbar' && chips && <Box className="tableControl">{chips}</Box>}
        </Grid>
        {placement === 'row' && chips && (
          <Grid container size="grow" spacing="none" sx={{ justifyContent: 'flex-end' }}>
            {chips}
          </Grid>
        )}
      </Grid>
      {collapsible && <Collapse in={!!hasActiveFilters || isMobile}>{collapsible}</Collapse>}
    </Stack>
  )
}
