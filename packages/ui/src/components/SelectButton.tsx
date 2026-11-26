import type { ReactNode } from 'react'
import { Select } from '@ui/components/Select'
import { Spinner } from '@ui/components/Spinner'
import type { SxProps } from '@ui/lib/mui'

/**
 * A closed Select used as a button: it shows the current value and opens something else on click, usually a modal
 * list (the bridge's network picker, the token selector).
 */
export const SelectButton = ({
  value,
  loading = false,
  disabled = false,
  onClick,
  sx,
  testId,
}: {
  value: ReactNode
  loading?: boolean
  disabled?: boolean
  onClick: () => void
  sx?: SxProps
  testId?: string
}) => (
  <Select
    value=""
    onClick={disabled || loading ? undefined : onClick}
    open={false}
    disabled={disabled || loading}
    displayEmpty
    size="medium"
    renderValue={() => (loading ? <Spinner useTheme={true} /> : value)}
    sx={sx}
    data-testid={testId}
  />
)
