import { useState } from 'react'
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Grid from '@mui/material/Grid'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import { Badge } from '@ui/components/Badge'
import { NumericTextField } from '@ui/features/forms/controls/NumericTextField'
import { SLIPPAGE, type SlippageType } from '@ui/features/forms/slippage/slippage.utils'
import { type SlippageSettingsFormData } from '@ui/features/forms/slippage/useSlipageSettingsForm'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import { decimal, decimalGreaterThan } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'

export const SlippageFormField = ({
  type,
  form: {
    update,
    values,
    formState: { errors },
  },
  isActive,
}: {
  type: SlippageType
  isActive: boolean
  form: ValidatedForm<SlippageSettingsFormData>
}) => {
  const { title, helper, presets, min, max } = SLIPPAGE[type]
  const value = values[type]
  const [isCustom, setIsCustom] = useState(!presets.includes(value!))
  const error = errors[type]
  return (
    <Stack>
      {/* Labels become blue on focus, but in this one-off we don't want that as it's the only form option */}
      <Stack sx={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <FormLabel>{title}</FormLabel>
        {isActive && <Badge color="active" size="extraSmall" label={t`Current`} />}
      </Stack>
      <Grid
        container
        component={RadioGroup}
        name={type}
        value={isCustom ? null : value}
        onChange={e => {
          setIsCustom(false)
          update({ [type]: e.target.value as Decimal }, { mode: 'immediate' })
        }}
        data-testid="slippage-radio-group"
      >
        {presets.map(preset => (
          <Grid size={3} key={preset} sx={{ display: 'flex', alignItems: 'middle' }}>
            <FormControlLabel value={preset} label={formatNumber(preset, 'percent.rate')} control={<Radio />} />
          </Grid>
        ))}
        <Grid size={6}>
          <NumericTextField
            fullWidth
            variant="standard"
            value={isCustom ? value : undefined}
            placeholder={t`Custom`}
            adornment="percentage"
            data-testid="slippage-input"
            slotProps={{ input: { sx: { color: t => (isCustom ? 'inherit' : t.design.Text.TextColors.Disabled) } } }}
            error={!!error}
            onChange={value => update({ [type]: decimal(value) }, { mode: 'immediate' })}
            // Toggle to 'custom' the moment you click the text input
            onFocus={() => setIsCustom(true)}
            onBlur={() => setIsCustom(!presets.includes(value!))}
          />
        </Grid>
      </Grid>
      {error ? (
        <Alert severity="error" variant="outlined">
          <AlertTitle>{error.message}</AlertTitle>
        </Alert>
      ) : maybe(value, value => decimalGreaterThan(value, max)) ? (
        <Alert severity="warning" variant="outlined">
          <AlertTitle>{t`High ${type} slippage selected!`}</AlertTitle>
          {t`This may lead to fewer tokens received and potential loss of funds. Proceed with caution.`}{' '}
          {t`Max. recommended slippage is ${formatNumber(max, 'percent.rate')}`}
        </Alert>
      ) : (
        maybe(value, value => decimalGreaterThan(min, value)) && (
          <Alert severity="warning" variant="outlined">
            <AlertTitle>{t`Low ${type} slippage selected!`}</AlertTitle>
            {t`Your transaction may fail if price moves slightly. Consider increasing slippage if it doesn't go through.`}
          </Alert>
        )
      )}
      <FormHelperText>{helper}</FormHelperText>
    </Stack>
  )
}
