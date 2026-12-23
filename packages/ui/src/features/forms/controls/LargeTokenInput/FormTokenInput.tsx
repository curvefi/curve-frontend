import type { Decimal } from '@primitives/decimal.utils'
import { getFieldError, type RelatedField } from '@ui/features/forms/getFieldError'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import type { FieldName } from '@ui/lib/validation/types'
import { type AmountSources, getTokenInputValue } from './large-token-input.utils'
import { LargeTokenInput, type LargeTokenInputProps } from './LargeTokenInput'

export type TokenInputForm = Pick<ValidatedForm<Record<string, unknown>>, 'values' | 'params' | 'formState'>

/**
 * Clearing the input writes undefined, so the field must accept both a decimal and undefined.
 * `Decimal | undefined extends T[K]` checks whether field K accepts every value the input can write.
 */
type WritableAmountKey<T> = { [K in FieldName<T>]: Decimal | undefined extends T[K] ? K : never }[FieldName<T>]

/**
 * Infer the form from `form` and the selected keys from `name`.
 * For a union of field names, every member must accept the update.
 * Context and computed amounts are available when the input is always disabled.
 */
export type TokenFieldProps<TForm extends TokenInputForm, K extends string> = {
  form: TForm & AmountSources<NoInfer<K>>
} & (
  | { name: K & WritableAmountKey<NoInfer<TForm['values']>>; disabled?: boolean }
  | { name: K & FieldName<NoInfer<TForm['params']>>; disabled: true }
)

/**
 * Binds a token input to a form value, using query errors and an optional maximum.
 * Touched-field errors take precedence over query errors, which take precedence over the helper message.
 * Related-field errors appear when either the input or the related field is touched, unless ignoreTouched is set.
 */
export const FormTokenInput = <TForm extends TokenInputForm, K extends string>({
  relatedFields,
  max,
  validationError,
  message,
  form,
  name,
  disabled,
  ...inputProps
}: TokenFieldProps<TForm, K> &
  Omit<LargeTokenInputProps, 'name' | 'value' | 'maxBalance'> & {
    relatedFields?: RelatedField<NoInfer<FieldName<TForm['formState']['errors']>>>[]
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
