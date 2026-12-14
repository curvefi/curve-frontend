import Stack, { type StackProps } from '@mui/material/Stack'
import { applySxProps } from '@ui/lib/mui'

export const MobileFormBottomBar = ({ sx, ...props }: StackProps) => (
  <Stack
    {...props}
    sx={applySxProps(
      {
        position: 'sticky',
        bottom: 0,
        zIndex: t => t.zIndex.mobileStepper,
        backgroundColor: t => t.design.Layer[1].Fill,
      },
      sx,
    )}
  />
)
