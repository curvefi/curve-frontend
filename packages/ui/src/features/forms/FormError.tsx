import type { ReactNode } from 'react'
import type { Nullish } from '@primitives/objects.utils'
import { WithWrapper } from '@ui/components/WithWrapper'
import { useIsMobileFormDrawer } from '@ui/features/form-context/FormPlacementContext'
import { AlertDisableForm } from '@ui/features/forms/AlertDisableForm'
import { MobileFormBottomBar } from '@ui/features/forms/MobileFormBottomBar'

export const FormError = ({ error, label }: { error: Error | Nullish; label: ReactNode }) => {
  const isMobileDrawer = useIsMobileFormDrawer()
  return (
    <WithWrapper shouldWrap={isMobileDrawer} Wrapper={MobileFormBottomBar}>
      <AlertDisableForm>{error?.message ?? label}</AlertDisableForm>
    </WithWrapper>
  )
}
