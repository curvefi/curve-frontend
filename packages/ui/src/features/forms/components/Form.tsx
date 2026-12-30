import { type ReactNode } from 'react'
import { FormContent } from '@ui/features/forms/components/FormContent'
import type { FormSubmitHandler } from '@ui/features/forms/useFormValidation'

/**
 * A form element with a content wrapper and development form state display.
 * Supports a footer below the form (outside the background area).
 */
export const Form = ({
  onSubmit,
  children,
  footer,
  ...props
}: {
  onSubmit: FormSubmitHandler
  children: ReactNode
  footer: ReactNode
  'data-testid'?: string
}) => (
  <form {...props} onSubmit={event => void onSubmit(event)} style={{ overflowWrap: 'break-word' }}>
    <FormContent footer={footer}>{children}</FormContent>
  </form>
)
