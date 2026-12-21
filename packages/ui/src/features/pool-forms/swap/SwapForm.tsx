import type { ComponentProps, ReactNode } from 'react'
import Alert, { type AlertColor } from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import type { Decimal } from '@primitives/decimal.utils'
import { Form } from '@ui/features/forms/components/Form'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { FormButton } from '@ui/features/forms/FormButton'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ArrowsHorizontalIcon } from '@ui/icons/ArrowsHorizontalIcon'
import { t } from '@ui/lib/i18n'
import type { PoolFormProps } from '../pool-form.types'
import { LowExchangeRateModal } from './LowExchangeRateModal'
import { reverseSwap, type SwapComputed, type SwapValues } from './swap-form.utils'
import { SwapTokenInput } from './SwapTokenInput'

const { Spacing } = SizesAndSpaces

export const SwapForm = ({
  form,
  tokens,
  max,
  canSwapWrapped,
  onSubmit,
  isPending,
  isLoading,
  wallet,
  userAddress,
  error,
  footer,
  poolAlert,
  lowExchangeRate,
  lowRateModal,
}: PoolFormProps & {
  form: ValidatedForm<SwapValues, object, SwapComputed>
  max: QueryProp<Decimal>
  canSwapWrapped: boolean
  poolAlert?: { severity: AlertColor; message: ReactNode }
  lowExchangeRate: QueryProp<boolean>
  lowRateModal: Omit<ComponentProps<typeof LowExchangeRateModal>, 'disabled'>
}) => (
  <Form onSubmit={onSubmit} footer={footer}>
    <Stack sx={{ gap: Spacing.xxs }}>
      <SwapTokenInput form={form} tokens={tokens} side="pay" max={max} disabled={isPending} />
      <IconButton
        type="button"
        disabled={isPending || !tokens}
        onClick={() => form.update(reverseSwap(form.values), { mode: 'immediate' })}
        data-testid="pool-swap-reverse"
        size="small"
      >
        <ArrowsHorizontalIcon sx={{ rotate: '90deg' }} />
      </IconButton>
      <SwapTokenInput form={form} tokens={tokens} side="receive" max={max} disabled={isPending} />
    </Stack>
    {canSwapWrapped && (
      <CheckboxField
        label={t`Swap Wrapped`}
        checked={form.values.isWrapped}
        disabled={isPending}
        testIdPrefix="pool-swap-wrapped"
        onChange={({ target: { checked } }) => form.update({ isWrapped: checked }, { mode: 'immediate' })}
      />
    )}
    {poolAlert && (
      <Alert severity={poolAlert.severity} variant="outlined" data-testid="pool-swap-pool-alert">
        {poolAlert.message}
      </Alert>
    )}
    {lowExchangeRate.data && (
      <Alert severity="warning" variant="outlined" data-testid="pool-swap-low-rate-alert">
        {t`This swap has a low exchange rate.`}
      </Alert>
    )}
    <FormButton
      {...wallet}
      pending={isPending}
      loading={isLoading}
      disabled={form.isDisabled}
      label={t`Swap`}
      testId="pool-swap-submit"
      connectWalletTestId="pool-swap-connect-wallet"
    />
    <FormAlerts
      error={error}
      formErrors={form.formState.visibleErrors}
      handledErrors={['inputAmount', 'outputAmount', 'maxAmount', 'maxOutput']}
      userAddress={userAddress}
    />
    <LowExchangeRateModal {...lowRateModal} disabled={form.isDisabled || isLoading} />
  </Form>
)
