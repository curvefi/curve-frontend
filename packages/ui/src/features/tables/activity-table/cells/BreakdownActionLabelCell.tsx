import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { InlineTableCell } from '@ui/components/InlineTableCell'
import { mapBreakpoints } from '@ui/features/themes/basic-theme'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { IndentIcon } from '@ui/icons/IndentIcon'

const { IconSize, Spacing } = SizesAndSpaces

// The inset of the user activity indicator if it is present. Don't have a better width inference solution atm.
const indicatorInset = mapBreakpoints(
  IconSize.md,
  (width, breakpoint) => `calc(${width} + ${Spacing.sm[breakpoint]} - ${Spacing.md[breakpoint]})`,
)

/** Action label of a breakdown row, indented under the action of its parent row */
export const BreakdownActionLabelCell = ({ label, isUserActivity }: { label: string; isUserActivity: boolean }) => (
  <InlineTableCell sx={isUserActivity ? { paddingInlineStart: indicatorInset } : undefined}>
    <Typography variant="tableCellValue" color="textSecondary">
      <Stack component="span" direction="row" sx={{ gap: Spacing.xs, alignItems: 'center' }}>
        <IndentIcon fontSize="small" />
        {label}
      </Stack>
    </Typography>
  </InlineTableCell>
)
