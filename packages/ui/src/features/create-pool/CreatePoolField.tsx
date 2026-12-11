import { type ReactNode, useId } from 'react'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { fromEntries, maybe } from '@primitives/objects.utils'
import type { FormUpdates, UseFormReturn } from '@ui/features/forms'
import { NumericTextField } from '@ui/features/forms/controls/NumericTextField'
import type { PoolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { decimal, decimalDiv, decimalMultiply } from '@ui/lib/decimal'
import type { CreatePoolFormValues, CreatePoolInitialPriceField, PoolParameter, PoolParameters } from './types'

/**
 * Binds compact text and numeric inputs to the form, including conversion, labels and field errors.
 * Ideally the text/number components should be children, but I think this solution makes sense to share the error handling.
 **/
export const CreatePoolField = ({
  form: {
    values,
    update,
    isTouched,
    formState: { errors },
  },
  name,
  inputType,
  label,
  helperText,
  unit,
  disabled,
  placeholder,
  additionalUpdates,
  displayScale,
}: {
  form: UseFormReturn<CreatePoolFormValues>
  label: string
  helperText?: ReactNode
  unit?: string
  disabled: boolean
  placeholder?: string
  additionalUpdates?: FormUpdates<CreatePoolFormValues>
  displayScale?: PoolParameter['displayScale']
} & (
  | { inputType: 'text'; name: 'poolName' | 'symbol' }
  | { inputType?: 'number'; name: keyof PoolParameters | PoolAmountField | CreatePoolInitialPriceField }
)) => {
  const id = useId()
  const error = isTouched(name) && errors[name]?.message
  const inputProps = { id, size: 'small', variant: 'outlined', error: !!error, disabled, placeholder } as const
  return (
    <FormControl error={!!error} fullWidth>
      <FormLabel htmlFor={id}>{label}</FormLabel>
      {inputType === 'text' ? (
        <TextField
          {...inputProps}
          value={values[name] ?? ''}
          onChange={event => update({ ...additionalUpdates, ...fromEntries([[name, event.target.value]]) })}
        />
      ) : (
        <NumericTextField
          {...inputProps}
          value={maybe(values[name], value => decimalDiv(value, displayScale ?? '1'))}
          onChange={value =>
            update({
              ...additionalUpdates,
              [name]: maybe(decimal(value), value => decimalMultiply(value, displayScale ?? '1')),
            })
          }
          slotProps={{ input: { endAdornment: unit && <InputAdornment position="end">{unit}</InputAdornment> } }}
        />
      )}
      {(error || helperText) && <FormHelperText>{error || helperText}</FormHelperText>}
    </FormControl>
  )
}
