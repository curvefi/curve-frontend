import { useMemo } from 'react'
import type { Suite } from 'vest'
import { isEmpty, mapRecord } from '@primitives/objects.utils'
import type { FieldsOf, ValidationErrors, ValidationKey } from '@ui/lib/validation/types'

/** Synchronous validation with retained field errors and an independent full validity check. */
export function useVestValidation<TValidatedForm extends object, TField extends ValidationKey<TValidatedForm>>(
  validationSuite: Suite<TField, string>,
  resetVersion: number,
  data: FieldsOf<TValidatedForm>,
  fieldsToValidate: ValidationKey<TValidatedForm>[],
) {
  'use no memo' // Vest mutates suite state; preserve explicit reset timing.

  const { validation } = useMemo(() => {
    validationSuite.reset()
    return { validation: validationSuite, resetVersion }
  }, [validationSuite, resetVersion])

  // run vest validation, which only creates errors for the fields given.
  const errors: ValidationErrors<TValidatedForm> = mapRecord(
    validation.run(data, fieldsToValidate).getErrors(),
    (_, [message]) => new Error(message),
  )

  // To check full form validity, run runStatic, which changes state. We use a snapshot to restore it after validating.
  const snapshot = validation.dump()
  try {
    return { errors, isValid: isEmpty(validation.runStatic(data).getErrors()) }
  } finally {
    validation.resume(snapshot)
  }
}
