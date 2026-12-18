import { type ReactNode, useId } from 'react'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { fromEntries } from '@primitives/objects.utils'
import { NumericTextField } from '@ui/features/forms/controls/NumericTextField'
import { getFieldError } from '@ui/features/forms/getFieldError'
import type { PoolAmountField } from '@ui/features/pool-forms/pool-form.utils'
import { decimal } from '@ui/lib/decimal'
import type {
  CreatePoolValidatedForm,
  CreatePoolInputs,
  CreatePoolComputed,
  CreatePoolInitialPriceField,
  CreatePoolOracleAddressField,
  CreatePoolOracleMethodField,
  PoolParameters,
} from './types'

/**
 * Binds compact text and numeric inputs to the form, including conversion, labels and field errors.
 * Ideally the text/number components should be children, but I think this solution makes sense to share the error handling.
 **/
export const CreatePoolField = ({
  form: { values, params, update, formState },
  name,
  inputType,
  label,
  helperText,
  unit,
  disabled,
  placeholder,
  additionalUpdates,
  relatedFields = [],
}: {
  form: CreatePoolValidatedForm
  label: string
  helperText?: ReactNode
  unit?: string
  disabled: boolean
  placeholder?: string
  relatedFields?: (keyof CreatePoolComputed)[]
  additionalUpdates?: Partial<CreatePoolInputs>
} & (
  | { inputType: 'text'; name: 'poolName' | 'symbol' | CreatePoolOracleAddressField | CreatePoolOracleMethodField }
  | { inputType?: 'number'; name: keyof PoolParameters | PoolAmountField | CreatePoolInitialPriceField }
)) => {
  const id = useId()
  const error = getFieldError(
    formState,
    name,
    // Vest retains the previous balance error when token data disappears.
    // getFieldError checks touch state against raw errors, so skip unavailable computed fields.
    [
      {
        field: relatedFields.filter(field => params[field] !== undefined),
        // Automatically calculated seed amounts are read-only and never touched.
        ignoreTouched: disabled,
      },
    ],
  )?.message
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
          value={values[name]}
          onChange={value => update({ ...additionalUpdates, ...fromEntries([[name, decimal(value)]]) })}
          slotProps={{ input: { endAdornment: unit && <InputAdornment position="end">{unit}</InputAdornment> } }}
        />
      )}
      {(error || helperText) && <FormHelperText>{error || helperText}</FormHelperText>}
    </FormControl>
  )
}
