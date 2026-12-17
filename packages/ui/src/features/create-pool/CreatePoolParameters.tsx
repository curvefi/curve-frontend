import FormControlLabel from '@mui/material/FormControlLabel'
import Grid from '@mui/material/Grid'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import { UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { Accordion } from '@ui/components/Accordion'
import type { FormControl } from '@ui/features/forms/useFormValidation'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { EMPTY_POOL_PARAMETERS } from './constants'
import {
  createPoolInitialPriceField,
  createPoolTokenSymbolField,
  getCreatePoolInitialPrices,
  getCreatePoolInitialPriceIndices,
} from './create-pool.utils'
import { CreatePoolField } from './CreatePoolField'
import { CreatePoolTokenOracles } from './CreatePoolTokenOracles'
import type {
  CreatePoolInputs,
  CreatePoolOracleProps,
  PoolParameter,
  PoolParameterRanges,
  PoolPreset,
  PoolTypeOption,
} from './types'

const { Spacing } = SizesAndSpaces
const CREATE_POOL_GRID_SIZE = { mobile: 12, tablet: 6 } as const

const ParameterField = ({
  form,
  name,
  label,
  unit,
  helperText,
  ranges,
  disabled,
}: PoolParameter & { form: FormControl<CreatePoolInputs>; disabled: boolean; ranges: PoolParameterRanges }) => (
  <Grid size={CREATE_POOL_GRID_SIZE}>
    <CreatePoolField
      form={form}
      name={name}
      label={label}
      helperText={helperText(form.values, ranges)}
      unit={unit}
      disabled={disabled}
      additionalUpdates={{ preset: 'custom' }}
    />
  </Grid>
)

export const CreatePoolParameters = ({
  form,
  disabled,
  poolType,
  preset,
  ranges,
  tokenSymbol,
  assets,
  blockchainId,
}: CreatePoolOracleProps & {
  form: FormControl<CreatePoolInputs>
  disabled: boolean
  poolType: PoolTypeOption | undefined
  preset: PoolPreset | undefined
  ranges: PoolParameterRanges
  tokenSymbol: string | undefined
}) => {
  const {
    values,
    formState: { errors },
  } = form
  const update: FormValues<CreatePoolInputs>['update'] = form.update
  if (!poolType) {
    return (
      // empty state until the pool type is chosen
      <Grid container spacing={Spacing.sm}>
        {EMPTY_POOL_PARAMETERS.map(parameter => (
          <Grid key={parameter.name} size={CREATE_POOL_GRID_SIZE}>
            <CreatePoolField
              form={form}
              name={parameter.name}
              label={parameter.label}
              unit={parameter.unit}
              placeholder={UNAVAILABLE_NOTATION}
              disabled
            />
          </Grid>
        ))}
      </Grid>
    )
  }
  const { CurvePreview, presets, parameters, requiresInitialPrices } = poolType
  return (
    <>
      <RadioGroup row value={preset?.id ?? 'custom'}>
        {presets.map(({ id, label, values: presetValues }) => (
          <FormControlLabel
            key={id}
            value={id}
            control={
              <Radio
                size="small"
                disabled={disabled}
                onChange={() => update({ preset: id, ...presetValues }, { mode: 'immediate' })}
              />
            }
            label={label}
          />
        ))}
        <FormControlLabel
          value="custom"
          control={
            <Radio
              size="small"
              disabled={disabled}
              onChange={() => update({ preset: 'custom' }, { mode: 'immediate' })}
            />
          }
          label={t`Custom`}
        />
      </RadioGroup>
      <Stack sx={{ gap: Spacing.md }}>
        {CurvePreview && (
          <CurvePreview
            amplification={errors.amplification ? undefined : values.amplification}
            gamma={errors.gamma ? undefined : values.gamma}
            initialPrices={getCreatePoolInitialPrices(values, values.tokenCount).map((price, index) =>
              // Hide invalid prices from the preview. Prices start at token 1 because token 0 is the quote unit.
              errors[createPoolInitialPriceField(index + 1)] ? undefined : price,
            )}
            tokenCount={values.tokenCount}
            tokenSymbol={tokenSymbol}
          />
        )}
        <Grid container spacing={Spacing.sm}>
          {parameters
            .filter(parameter => !parameter.advanced)
            .map(parameter => (
              <ParameterField key={parameter.name} form={form} {...parameter} ranges={ranges} disabled={disabled} />
            ))}
        </Grid>
        {poolType.supportsTokenOracles && assets?.some(Boolean) && (
          <CreatePoolTokenOracles assets={assets} blockchainId={blockchainId} form={form} inputsDisabled={disabled} />
        )}
        {requiresInitialPrices && (
          <Grid container spacing={Spacing.sm}>
            {getCreatePoolInitialPriceIndices(values.tokenCount).map(index => (
              <Grid key={createPoolInitialPriceField(index)} size={CREATE_POOL_GRID_SIZE}>
                <CreatePoolField
                  form={form}
                  name={createPoolInitialPriceField(index)}
                  label={t`Initial price of ${values[createPoolTokenSymbolField(index)] ?? `${t`Token`} ${index + 1}`}`}
                  helperText={t`Price in units of ${tokenSymbol ?? `${t`Token`} 1`}`}
                  disabled={disabled}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Stack>
      <Accordion title={t`Advanced settings`} ghost>
        <Grid container spacing={Spacing.sm}>
          {parameters
            .filter(parameter => parameter.advanced)
            .map(parameter => (
              <ParameterField key={parameter.name} form={form} {...parameter} ranges={ranges} disabled={disabled} />
            ))}
        </Grid>
      </Accordion>
    </>
  )
}
