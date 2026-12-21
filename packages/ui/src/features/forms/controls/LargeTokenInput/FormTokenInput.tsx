import type { Decimal } from '@primitives/decimal.utils'
import { getFieldError, type RelatedField } from '@ui/features/forms/getFieldError'
import type { QueryProp } from '@ui/features/queries/util'
import type { FieldName } from '@ui/lib/validation/types'
import { LargeTokenInput, type LargeTokenInputProps } from './LargeTokenInput'

export type TokenInputForm<TFieldName extends string> = {
  values: Record<TFieldName, Decimal | undefined>
  formState: Parameters<typeof getFieldError>[0]
}

/**
 * Binds a token input to a form value, using query errors and an optional maximum.
 * Touched-field errors take precedence over query errors, which take precedence over the helper message.
 * Related-field errors appear when either the input or the related field is touched, unless ignoreTouched is set.
 */
export const FormTokenInput = <TForm extends TokenInputForm<TFieldName>, TFieldName extends string>({
  form: { values, formState },
  name,
  relatedFields,
  max,
  validationError,
  message,
  ...props
}: Omit<LargeTokenInputProps, 'name' | 'value' | 'maxBalance'> & {
  form: TForm
  name: TFieldName
  relatedFields?: RelatedField<FieldName<TForm['formState']['errors']>>[]
  max?: Pick<NonNullable<LargeTokenInputProps['maxBalance']>, 'chips' | 'onMax'> & { balance: QueryProp<Decimal> }
}) => {
  const error = getFieldError(formState, name, relatedFields) ?? validationError ?? max?.balance.error ?? null
  return (
    <LargeTokenInput
      {...props}
      name={name}
      value={values[name]}
      validationError={error}
      maxBalance={max && { balance: max.balance, chips: max.chips ?? 'max', onMax: max.onMax }}
      message={error?.message ?? message}
    />
  )
}
