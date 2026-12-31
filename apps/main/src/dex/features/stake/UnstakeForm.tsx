import { getProjectedGaugeShare } from '@/dex/queries/user-pool-share.query'
import { alertTypeToSeverity } from '@/dex/utils/alert.utils'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Alert from '@mui/material/Alert'
import { maybes } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { mapQuery } from '@ui/features/queries/util'
import { decimalNegate, decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { useUnstakeForm } from './hooks/useUnstakeForm'
import { StakingLpInput } from './StakingLpInput'

export const UnstakeForm = () => {
  const {
    form,
    maxLpAmount,
    isLoading,
    gas,
    position,
    crvApr,
    boost,
    tokenAlert,
    onSubmit,
    error,
    isPending,
    userAddress,
  } = useUnstakeForm()
  const stakedLpChange = decimalNegate(form.params.lpAmount)

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <PoolActionInfoList
          form={form}
          userAddress={userAddress}
          crvApr={crvApr}
          boost={boost}
          currentLpLabel={t`Staking shares`}
          currentLp={mapQuery(position, p => p.gaugeUser)}
          projectedLp={mapQuery(position, p => maybes([p.gaugeUser, stakedLpChange], decimalSum))}
          shareOfPool={mapQuery(position, p => p.gaugeShare)}
          projectedShareOfPool={mapQuery(position, p => getProjectedGaugeShare(p, stakedLpChange))}
          gas={gas}
        />
      }
    >
      <StakingLpInput
        form={form}
        balance={maxLpAmount}
        label={t`Unstake`}
        balanceTooltip={t`Staked balance`}
        testId="pool-unstake-lp-input"
      />
      {tokenAlert && !tokenAlert.isInformationOnly && (
        <Alert severity={alertTypeToSeverity[tokenAlert.alertType]}>{tokenAlert.message}</Alert>
      )}
      <EvmFormButton
        label={t`Unstake`}
        pending={isPending}
        loading={isLoading}
        disabled={form.isDisabled}
        testId="pool-unstake-submit"
        connectWalletTestId="pool-unstake-connect-wallet"
      />
      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['lpAmount', 'maxLpAmount']}
        userAddress={userAddress}
      />
    </Form>
  )
}
