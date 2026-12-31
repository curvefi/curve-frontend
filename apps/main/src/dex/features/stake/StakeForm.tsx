import { getProjectedGaugeShare } from '@/dex/queries/user-pool-share.query'
import { alertTypeToSeverity } from '@/dex/utils/alert.utils'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Alert from '@mui/material/Alert'
import { maybes } from '@primitives/objects.utils'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { mapQuery } from '@ui/features/queries/util'
import { decimalSum } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { useStakeForm } from './hooks/useStakeForm'
import { StakingLpInput } from './StakingLpInput'

export const StakeForm = () => {
  const {
    form,
    maxLpAmount,
    requiresApproval,
    isLoading,
    gas,
    gaugeStatus,
    position,
    crvApr,
    boost,
    tokenAlert,
    onSubmit,
    error,
    isPending,
    userAddress,
  } = useStakeForm()
  const { lpAmount } = form.params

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
          projectedLp={mapQuery(position, p => maybes([p.gaugeUser, lpAmount], decimalSum))}
          shareOfPool={mapQuery(position, p => p.gaugeShare)}
          projectedShareOfPool={mapQuery(position, p => getProjectedGaugeShare(p, lpAmount))}
          gas={gas}
        />
      }
    >
      <StakingLpInput
        form={form}
        balance={maxLpAmount}
        label={t`Stake`}
        message={t`Stake your LP tokens to earn gauge rewards`}
        testId="pool-stake-lp-input"
      />
      {gaugeStatus.data === 'inactive' && <Alert severity="warning">{t`This gauge is inactive.`}</Alert>}
      {tokenAlert && !tokenAlert.isInformationOnly && (
        <Alert severity={alertTypeToSeverity[tokenAlert.alertType]}>{tokenAlert.message}</Alert>
      )}
      <EvmFormButton
        label={[requiresApproval && t`Approve`, t`Stake`]}
        pending={isPending}
        loading={isLoading}
        disabled={form.isDisabled}
        testId="pool-stake-submit"
        connectWalletTestId="pool-stake-connect-wallet"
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
