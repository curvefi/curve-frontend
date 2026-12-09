import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Stack from '@mui/material/Stack'
import { formatNumber } from '@primitives/number.utils'
import { maybes } from '@primitives/objects.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { constQ, q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { useDepositRewardForm } from '../hooks/useDepositRewardForm'
import { AmountTokenInput } from './AmountTokenInput'
import { EpochInput } from './EpochInput'

const { Spacing } = SizesAndSpaces

export const DepositRewardForm = () => {
  const {
    chainId,
    poolAddress,
    blockchainId,
    userAddress,
    userBalance,
    isApproved,
    onSubmit,
    isPending,
    error,
    form,
    amount,
    gas,
    tokenUsdRate,
  } = useDepositRewardForm()

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      footer={
        <Stack sx={{ gap: Spacing.xs }}>
          <ActionInfo
            label={t`Reward value`}
            value={constQ(formatNumber(maybes([amount, tokenUsdRate], decimalMultiply), 'usd.amount'))}
            valueTooltip={tokenUsdRate && `${t`Token price`}: ${formatNumber(tokenUsdRate, 'usd.amount')}`}
            size="small"
          />
          <ActionInfoGasEstimate gas={q(gas)} isApproved={isApproved.data} />
        </Stack>
      }
    >
      <Stack sx={{ gap: Spacing.sm }}>
        <AmountTokenInput
          form={form}
          chainId={chainId}
          poolAddress={poolAddress}
          blockchainId={blockchainId}
          max={{ ...q(userBalance), fieldName: 'userBalance' as const }}
          disabled={isPending}
        />
        <EpochInput form={form} disabled={isPending} />
        <EvmFormButton
          pending={isPending}
          loading={form.isLoading || isApproved.isLoading}
          disabled={form.isDisabled}
          label={[isApproved.data === false && t`Approve`, t`Deposit`]}
          testId="deposit-reward-submit-button"
          connectWalletTestId="deposit-reward-connect-wallet-button"
        />
        <FormAlerts
          error={error ?? form.error}
          formErrors={form.formState.visibleErrors}
          handledErrors={['rewardTokenId', 'amount', 'epoch', 'userBalance']}
          userAddress={userAddress}
        />
      </Stack>
    </Form>
  )
}
