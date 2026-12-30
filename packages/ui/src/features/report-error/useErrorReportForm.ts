import type { ReactNode } from 'react'
import type { Nullish } from '@primitives/objects.utils'
import { normalize } from '@sentry/core'
import { useMutation } from '@tanstack/react-query'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { queryClient } from '@ui/features/queries/query-client'
import { captureUserReport } from '@ui/features/sentry'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export type ContactMethod = 'email' | 'telegram' | 'discord'

export type ErrorContext = { error: unknown; title: ReactNode; subtitle: ReactNode | Nullish }

export type ErrorReportFormValues = {
  address: string | undefined
  contactMethod: ContactMethod
  contact: string | undefined
  description: string | undefined
}

function useErrorReportMutation(onClose: () => void, { error, ...reportContext }: ErrorContext) {
  const {
    mutate,
    error: submitError,
    isPending,
    reset,
  } = useMutation(
    {
      mutationKey: ['submit-error-report'],
      onSuccess: onClose,
      mutationFn: (formData: ErrorReportFormValues) =>
        captureUserReport(error, {
          formData,
          url: window.location.href,
          context: {
            ...reportContext,
            // stringify error because sentry will simply call .toString() on non-Error objects
            error:
              typeof error == 'string'
                ? error
                : JSON.stringify(
                    normalize(
                      error instanceof Error
                        ? { ...error, name: error.name, message: error.message, stack: error.stack, cause: error.cause }
                        : error,
                    ),
                  ),
          },
        }),
    },
    queryClient, // root error boundary can be rendered outside QueryProvider, passing client allows useMutation to work
  )
  return { mutate, error: submitError, isPending, reset }
}

export const useErrorReportForm = (context: ErrorContext, onClose: () => void) => {
  const inputs = useFormValues<ErrorReportFormValues, ErrorContext>({
    defaultValues: { address: undefined, contactMethod: 'email', contact: undefined, description: undefined },
    context,
  })
  const { mutate, error, isPending, reset } = useErrorReportMutation(onClose, context)
  const form = useFormValidation({ inputs, validation: EmptyValidationSuite, computed: {}, isSubmitting: isPending })
  return { form, error, reset, onSubmit: form.handleSubmit(mutate) }
}
