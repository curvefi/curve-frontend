import { type ComponentProps, type ReactNode } from 'react'
import IconButton, { type IconButtonProps } from '@mui/material/IconButton'
import { Tooltip } from '@ui/components/Tooltip'
import { useCopyToClipboard } from '@ui/hooks/useCopyToClipboard'
import { CopyIcon } from '@ui/icons/CopyIcon'

type CopyIconButtonProps = {
  format?: (text: string) => string
  copyText: string | undefined
  label: string
  confirmationText: string
  confirmationMessage?: string
  children?: ReactNode
  /** Render a passive icon with a tooltip when nested inside another button. */
  interactive?: boolean
} & IconButtonProps

/**
 * retain IconButton's themed sizing without nesting buttons.
 * MUI adds a role and tabIndex even for component="span", so strip them at the DOM root.
 */
const PassiveIconRoot = (props: ComponentProps<'span'>) => <span {...props} role={undefined} tabIndex={undefined} />

export const CopyIconButton = ({
  copyText,
  format,
  label,
  confirmationText,
  confirmationMessage,
  children = <CopyIcon />,
  size = 'extraSmall',
  interactive = true,
  ...iconProps
}: CopyIconButtonProps) => {
  const onCopy = useCopyToClipboard({ copyText, format, confirmationText, confirmationMessage })
  return (
    <Tooltip title={label} placement="top">
      <IconButton
        size={size}
        {...iconProps}
        {...(interactive
          ? { onClick: onCopy }
          : { component: PassiveIconRoot, nativeButton: false, disableRipple: true })}
      >
        {children}
      </IconButton>
    </Tooltip>
  )
}
