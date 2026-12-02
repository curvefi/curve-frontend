import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import type { Nullish } from '@primitives/objects.utils'
import { useIsMobileFormDrawer } from '@ui/features/form-context/FormPlacementContext'
import { AlertDisableForm } from '@ui/features/forms/AlertDisableForm'

export const FormError = ({ error, label }: { error: Error | Nullish; label: ReactNode }) => {
  const isMobileDrawer = useIsMobileFormDrawer()
  return (
    <Box
      sx={{
        ...(isMobileDrawer && {
          position: 'sticky',
          bottom: 0,
          zIndex: t => t.zIndex.mobileStepper,
          backgroundColor: t => t.design.Layer[1].Fill,
        }),
      }}
    >
      <AlertDisableForm>{error?.message ?? label}</AlertDisableForm>
    </Box>
  )
}
