import type { Breakpoint } from '@mui/material'
import { mapRecord, type PartialRecord } from '@primitives/objects.utils'
import { useBreakpoint } from '@ui/hooks/useBreakpoints'
import { ActivityColumnId } from '../columns/columns.enum'

type VisibilityProps = {
  /** Not all activity tables have the data for USD values, hence we might want to omit that column. */
  hasValue: boolean
}

type ColumnOverrides = PartialRecord<ActivityColumnId, boolean>
type VisibilityOverrides = ColumnOverrides & PartialRecord<Breakpoint, ColumnOverrides>

/** Applies column overrides for the current breakpoint, falling back to overrides shared across screens. */
export const useActivityVisibility = ({ hasValue }: VisibilityProps, overrides?: VisibilityOverrides) => {
  const breakpoint = useBreakpoint()
  const breakpointOverrides = overrides?.[breakpoint]
  const isMobile = breakpoint === 'mobile'

  const defaults = {
    [ActivityColumnId.Time]: !isMobile,
    [ActivityColumnId.Action]: true,
    [ActivityColumnId.Value]: hasValue,
    [ActivityColumnId.Amount]: !isMobile || !hasValue,
    [ActivityColumnId.Address]: !isMobile,
  }

  return mapRecord(defaults, (column, visible) => breakpointOverrides?.[column] ?? overrides?.[column] ?? visible)
}
