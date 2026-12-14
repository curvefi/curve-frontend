import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Stack from '@mui/material/Stack'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { useAddRewardTokenForm } from '../hooks/useAddRewardTokenForm'
import { DistributorInput } from './DistributorInput'
import { TokenSelector } from './TokenSelector'

const { Spacing } = SizesAndSpaces

export const AddRewardTokenForm = () => {
  const { chainId, poolAddress, userAddress, onSubmit, error, form, gas, isLoading, inputDisabled } =
    useAddRewardTokenForm()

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
