import type { Decimal } from '@primitives/decimal.utils'
import { getFieldError, type RelatedField } from '@ui/features/forms/getFieldError'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import type { FieldName, ValidationKey } from '@ui/lib/validation/types'
import { type AmountSources, getTokenInputValue } from './large-token-input.utils'
import { LargeTokenInput, type LargeTokenInputProps } from './LargeTokenInput'

type Amount = Decimal | undefined

/** Clearing the input writes undefined, so the field must accept both a decimal and undefined. */
type WritableAmountKey<T> = { [K in FieldName<T>]: Amount extends T[K] ? K : never }[FieldName<T>]

/** For a union of field names, every member must accept the update. */
export type EditableAmountForm<
  TValues extends object,
  TContext extends object,
  TComputed extends object,
  K extends string,
> = ValidatedForm<TValues, TContext, TComputed> &
  AmountSources<NoInfer<K>> & {
    update: [K] extends [WritableAmountKey<NoInfer<TValues>>]
      ? (patch: Partial<Record<K, Decimal | undefined>>) => void
      : never
  }

/** Context and computed amounts are available when the input is always disabled. */
export type TokenFieldProps<
  TValues extends object,
  TContext extends object,
  TComputed extends object,
  K extends string,
> =
  | { form: EditableAmountForm<TValues, TContext, TComputed, K>; name: K; disabled?: boolean }
  | {
      form: ValidatedForm<TValues, TContext, TComputed> & AmountSources<NoInfer<K>>
      name: K & FieldName<NoInfer<TValues & TContext & TComputed>>
      disabled: true
    }

/**
 * Binds a token input to a form value, using query errors and an optional maximum.
 * Touched-field errors take precedence over query errors, which take precedence over the helper message.
 * Related-field errors appear when either the input or the related field is touched, unless ignoreTouched is set.
 */
export const FormTokenInput = <
  TValues extends object,
  TContext extends object,
  TComputed extends object,
  K extends string,
>({
  relatedFields,
  max,
  validationError,
  message,
  form,
  name,
  disabled,
  ...inputProps
}: TokenFieldProps<TValues, TContext, TComputed, K> &
  Omit<LargeTokenInputProps, 'name' | 'value' | 'maxBalance'> & {
    relatedFields?: RelatedField<NoInfer<ValidationKey<TValues & TComputed>>>[]
    max?: Pick<NonNullable<LargeTokenInputProps['maxBalance']>, 'chips' | 'onMax'> & { balance: QueryProp<Decimal> }
  }) => {
  const error = getFieldError(form.formState, name, relatedFields) ?? validationError ?? max?.balance.error ?? null
  return (
    <LargeTokenInput
      {...inputProps}
      disabled={disabled}
      name={name}
      value={getTokenInputValue<K>({ form, name })}
      validationError={error}
      maxBalance={max && { balance: max.balance, chips: max.chips ?? 'max', onMax: max.onMax }}
      message={error?.message ?? message}
    />
  )
}
