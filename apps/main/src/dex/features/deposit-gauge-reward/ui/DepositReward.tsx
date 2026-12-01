import { useConnection } from 'wagmi'
import { useDepositReward } from '@/dex/entities/gauge/lib/reward-actions'
import { useDepositRewardEstimateGas } from '@/dex/entities/gauge/model/gauge-gas.query'
import { gaugeDepositRewardFormValidationSuite } from '@/dex/entities/gauge/model/gauge-validation'
import { useGaugeDepositRewardIsApproved } from '@/dex/entities/gauge/model/gauge.query'
import { useNetworks } from '@/dex/entities/networks'
import type { DepositRewardCalculatedValues, DepositRewardFormValues } from '@/dex/features/deposit-gauge-reward/types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { useTokenBalance } from '@evm-ui/hooks/useTokenBalance'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRate } from '@evm-ui/queries/token-usd-rate.query'
import Stack from '@mui/material/Stack'
import { formatNumber } from '@primitives/number.utils'
import { maybes } from '@primitives/objects.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { ActionInfoGasEstimate } from '@ui/features/forms/action-info/ActionInfoGasEstimate'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { TIME_FRAMES } from '@ui/lib/time'
import { usePoolContext } from '../../pool-context'
import { AmountTokenInput } from './AmountTokenInput'
import { EpochInput } from './EpochInput'

const { Spacing } = SizesAndSpaces

const defaultValues = { rewardTokenId: undefined, amount: undefined, epoch: TIME_FRAMES.WEEK } as const

export const DepositReward = () => {
  const { chainId, poolAddress } = usePoolContext()
  const { data: networks } = useNetworks()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues<DepositRewardFormValues, UserPoolParams>({
    defaultValues,
    context: { chainId, poolAddress, userAddress },
  })
  const userBalance = useTokenBalance({ ...inputs.params, tokenAddress: inputs.params.rewardTokenId })
  const isApproved = useGaugeDepositRewardIsApproved({ ...inputs.params, userBalance: userBalance.data })

  const { onSubmit, isPending, error } = useDepositReward({ chainId, poolAddress, onReset: inputs.reset })

  const form = useFormValidation<DepositRewardFormValues, UserPoolParams, DepositRewardCalculatedValues>({
    inputs,
    validation: gaugeDepositRewardFormValidationSuite,
    computed: { userBalance },
    isSubmitting: isPending,
    disabled: isApproved.isLoading,
  })
  const { amount } = form.values
  const gas = useDepositRewardEstimateGas(form.params)
  const { data: tokenUsdRate } = useTokenUsdRate({ chainId, tokenAddress: inputs.values.rewardTokenId })

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      footer={
        <Stack sx={{ gap: Spacing.xs }}>
          <ActionInfo
            label={t`Reward value`}
            value={formatNumber(maybes([amount, tokenUsdRate], decimalMultiply), 'usd.amount')}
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
          blockchainId={networks[chainId].blockchainId}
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
