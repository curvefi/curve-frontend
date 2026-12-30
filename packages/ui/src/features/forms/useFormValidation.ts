import type { BaseSyntheticEvent } from 'react'
import type { Suite } from 'vest'
import { mapRecord, objectKeys, pick, recordEntries } from '@primitives/objects.utils'
import { combineQueryState } from '@ui/features/queries/combine'
import type { AllowUndefined, Query } from '@ui/features/queries/util'
import { useShallowData } from '@ui/hooks/useShallowData'
import type { FieldName, ValidationErrors, ValidationKey } from '@ui/lib/validation/types'
import type { FormValues } from './useFormValues'
import { useVestValidation } from './useVestValidation'

export type FormSubmitHandler = (event?: BaseSyntheticEvent) => Promise<void> | void
export type UseFormHandleSubmit<T extends object> = (
  onSubmit: (data: T) => Promise<unknown> | void,
) => FormSubmitHandler

const getVisibleErrors = <T extends object>(
  errors: ValidationErrors<T>,
  touchedFields: object,
  isDirty: boolean,
  computed: Record<string, unknown>,
) =>
  recordEntries(errors)
    .filter(([field]) =>
      field in computed
        ? computed[field] !== undefined
        : field in touchedFields || (field.startsWith('root') && isDirty),
    )
    .map<[ValidationKey<T>, string]>(([field, error]) => [field, error.message])

/** Validate every input; defer computed checks while values debounce or results are missing. */
const getValidationFields = <T extends object>(data: T, computed: Record<string, unknown>, isDebouncing: boolean) =>
  (Object.keys(data) as FieldName<T>[]).filter(
    field => !(field in computed) || (!isDebouncing && computed[field] !== undefined),
  )

/** Validate inputs and computed limits; computed errors are visible once their data is ready. */
export function useFormValidation<
  TValues extends object,
  TContext extends object,
  TComputed extends object,
  TField extends ValidationKey<TValues & TComputed> = ValidationKey<TValues & TComputed>,
>({
  inputs,
  validation,
  computed,
  isSubmitting,
  disabled = false,
}: {
  inputs: FormValues<TValues, TContext>
  validation: Suite<TField, string>
  /** Computed fields override matching inputs for display, validation and submission. */
  computed: { [K in keyof TComputed]: Query<TComputed[K]> }
  isSubmitting: boolean
  disabled?: boolean
}) {
  const { values, touchedFields, dirtyFields, isDirty, isDebouncing, resetVersion, params: inputParams } = inputs

  const { error, isLoading } = combineQueryState(...Object.values<Query<unknown>>(computed))
  const computedValues = mapRecord(computed, (_, q) => q.data) as AllowUndefined<TComputed>
  const data = useShallowData({ ...values, ...computedValues })

  const { errors, isValid } = useVestValidation<TValues & TComputed, TField>(
    validation,
    resetVersion,
    data,
    getValidationFields(data, computedValues, isDebouncing),
  )
  const isDisabled = disabled || isDebouncing || !isValid || isSubmitting

  return {
    ...inputs,
    values: useShallowData<TValues>(pick(data, ...objectKeys(values))),
    params: useShallowData({ ...inputParams, ...computedValues }),
    handleSubmit: (onSubmit => async (event?: BaseSyntheticEvent) => {
      event?.preventDefault()
      if (!isDisabled) await onSubmit(data) // Modals call this directly, button state doesn't cover every submission
    }) satisfies UseFormHandleSubmit<TValues & AllowUndefined<TComputed>>,
    formState: {
      errors,
      touchedFields,
      dirtyFields,
      isDirty,
      isValid,
      isSubmitting,
      visibleErrors: getVisibleErrors<TValues & TComputed>(errors, touchedFields, isDirty, computedValues),
    },
    error,
    isLoading: isDebouncing || isLoading || isSubmitting,
    isDisabled,
  }
}

export type ValidatedForm<
  TValues extends object,
  TContext extends object = object,
  TComputed extends object = object,
> = ReturnType<typeof useFormValidation<TValues, TContext, TComputed>>
