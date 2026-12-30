import Stack from '@mui/material/Stack'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { RewardsTable } from '@ui/features/rewards/RewardsTable'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { usePoolClaim } from './usePoolClaim'

const { Spacing } = SizesAndSpaces

export const PoolRewards = () => {
  const {
    rows,
    total,
    claimAll,
    hasClaimableCrv,
    hasClaimableRewards,
    crvGas,
    rewardsGas,
    isVisible,
    userAddress,
    submissionErrors,
    formErrors,
  } = usePoolClaim()
  if (!isVisible) return null
  return (
    <RewardsTable rows={rows} total={total} claimAll={claimAll}>
      <Stack sx={{ padding: Spacing.sm, gap: Spacing.xs }}>
        {hasClaimableCrv && <ActionInfoGasEstimate gas={crvGas} label={t`Claim CRV tx cost`} />}
        {hasClaimableRewards && <ActionInfoGasEstimate gas={rewardsGas} label={t`Claim other rewards tx cost`} />}
        <FormAlerts
          submissionErrors={submissionErrors}
          formErrors={formErrors}
          handledErrors={[]}
          userAddress={userAddress}
        />
      </Stack>
    </RewardsTable>
  )
}
