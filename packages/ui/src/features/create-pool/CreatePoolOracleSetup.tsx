import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Grid from '@mui/material/Grid'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { fromEntries } from '@primitives/objects.utils'
import { Accordion } from '@ui/components/Accordion'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { mapQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { CURVE_SOCIALS } from '@ui/lib/resource.constants'
import {
  createPoolOracleAcknowledgedField,
  createPoolOracleAddressField,
  createPoolOracleMethodField,
  getAssetChoiceUpdates,
} from './create-pool.utils'
import { CreatePoolField } from './CreatePoolField'
import type { CreatePoolFormProps, CreatePoolToken, StableSwapTokenConfig } from './types'

const { Spacing } = SizesAndSpaces
const ORACLE_FIELDS = [
  { field: createPoolOracleAddressField, label: t`Oracle address`, placeholder: '0x…' },
  { field: createPoolOracleMethodField, label: t`Rate method`, placeholder: 'exchangeRate()' },
] as const

export const CreatePoolOracleSetup = ({
  form,
  inputsDisabled,
  index,
  token,
  config: { rate, marketRate, oracleUnit },
}: Pick<CreatePoolFormProps, 'form' | 'inputsDisabled'> & {
  token: CreatePoolToken
  config: StableSwapTokenConfig
  index: number
}) => {
  const acknowledged = createPoolOracleAcknowledgedField(index)
  const fieldProps = { form, disabled: inputsDisabled, additionalUpdates: getAssetChoiceUpdates(index, 'oracle') }
  const format = (value: Decimal) => `1 ${token.symbol} = ${formatNumber(value, 'token.precise')} ${oracleUnit}`

  return (
    <Accordion title={t`Oracle setup`} defaultExpanded>
      <Stack sx={{ gap: Spacing.sm }}>
        <Grid container spacing={Spacing.sm}>
          {ORACLE_FIELDS.map(({ field, ...props }) => (
            <Grid key={field(index)} size={{ mobile: 12, tablet: 6 }}>
              <CreatePoolField {...props} {...fieldProps} name={field(index)} inputType="text" />
            </Grid>
          ))}
        </Grid>
        <Stack>
          <ActionInfo
            size="small"
            label={t`Oracle rate`}
            value={mapQuery(rate, value => (oracleUnit ? format(value) : formatNumber(value, 'token.precise')))}
          />
          <ActionInfo
            size="small"
            label={oracleUnit ? t`Market` : t`Market price (USD)`}
            value={
              marketRate &&
              mapQuery(marketRate, value => (oracleUnit ? format(value) : formatNumber(value, 'usd.amount')))
            }
          />
        </Stack>
        <Typography variant="bodyXsRegular" color="warning.main">
          {t`The rate must use 18 decimals. You cannot replace the oracle after deployment. If it stops responding, swaps and withdrawals may fail.`}
        </Typography>
        <CheckboxField
          checked={form.values[acknowledged]}
          disabled={inputsDisabled}
          label={t`I understand the pool stays hidden until Curve verifies the oracle`}
          onChange={event => form.update(fromEntries([[acknowledged, event.target.checked]]))}
        />
        <Alert severity="warning" variant="outlined">
          <AlertTitle>{t`Oracle not verified by Curve`}</AlertTitle>
          {t`The pool stays hidden on curve.finance until Curve verifies this oracle. You can still deploy it.`}{' '}
          <Link href={CURVE_SOCIALS.telegram.en} target="_blank" rel="noreferrer">{t`Contact us`}</Link>
        </Alert>
      </Stack>
    </Accordion>
  )
}
