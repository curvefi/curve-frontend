import { useConnection } from 'wagmi'
import { useAddRewardToken } from '@/dex/entities/gauge/lib/reward-actions'
import { useAddRewardTokenEstimateGas } from '@/dex/entities/gauge/model/gauge-gas.query'
import { gaugeAddRewardFormValidationSuite } from '@/dex/entities/gauge/model/gauge-validation'
import { useGaugeRewardsDistributors, useIsDepositRewardAvailable } from '@/dex/entities/gauge/model/gauge.query'
import type { AddRewardFormValues } from '@/dex/features/add-gauge-reward-token/types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import Stack from '@mui/material/Stack'
import { useFormSync } from '@ui/features/forms'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { usePoolContext } from '../../pool-context'
import { DistributorInput } from './DistributorInput'
import { TokenSelector } from './TokenSelector'

const { Spacing } = SizesAndSpaces

export const AddRewardToken = () => {
  const { chainId, poolAddress } = usePoolContext()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<AddRewardFormValues, UserPoolParams>({
    defaultValues: { rewardTokenId: undefined, distributorId: undefined },
    context: { chainId, poolAddress, userAddress },
  })
  const distributors = useGaugeRewardsDistributors(inputs.params)
  const rewardsAvailable = useIsDepositRewardAvailable(inputs.params)
  const { onSubmit, isPending, error } = useAddRewardToken({
    chainId,
    poolAddress,
    onReset: () => inputs.reset({ rewardTokenId: undefined }), // keep distributor in case of adding multiple rewards
  })

  const disabled = distributors.isLoading || rewardsAvailable.isLoading || !rewardsAvailable.data
  const form = useFormValidation({
    inputs,
    validation: gaugeAddRewardFormValidationSuite,
    computed: {},
    isSubmitting: isPending,
    disabled,
  })
  useFormSync(form, { distributorId: userAddress }, !!userAddress && !form.isTouched('distributorId'))

  const gas = useAddRewardTokenEstimateGas(form.params, form.formState.isValid)
  const isLoading = form.isLoading || distributors.isLoading || rewardsAvailable.isLoading
  const inputDisabled = disabled || isPending

  return (
    <Form onSubmit={form.handleSubmit(onSubmit)} footer={<ActionInfoGasEstimate gas={q(gas)} />}>
      <Stack sx={{ gap: Spacing.sm }}>
        <Stack direction={{ mobile: 'column', tablet: 'row' }} sx={{ gap: Spacing.sm }}>
          <TokenSelector
            form={form}
            chainId={chainId}
            poolAddress={poolAddress}
            userAddress={userAddress}
            disabled={inputDisabled}
          />
          <DistributorInput form={form} disabled={inputDisabled} />
        </Stack>
        <EvmFormButton
          disabled={form.isDisabled}
          loading={isLoading}
          label={t`Add Reward`}
          testId="add-reward-submit-button"
          connectWalletTestId="add-reward-connect-wallet-button"
        />
        <FormAlerts
          error={error ?? form.error}
          formErrors={form.formState.visibleErrors}
          handledErrors={['distributorId']}
          userAddress={userAddress}
        />
      </Stack>
    </Form>
  )
}
