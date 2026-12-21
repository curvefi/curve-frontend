import { noop } from 'lodash'
import { useResetPositionForm } from '@/llamalend/features/manage-liquidation/hooks/useResetPositionForm'
import { ResetPositionInfoList } from '@/llamalend/features/manage-liquidation/ui/ResetPositionInfoList'
import { useMarketContext } from '@/llamalend/features/market-context'
import type { NetworkDict } from '@/llamalend/llamalend.types'
import { LoanFormTokenInput } from '@/llamalend/widgets/action-card/LoanFormTokenInput'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Stack from '@mui/material/Stack'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

export const ResetPositionForm = ({ networks }: { networks: NetworkDict<LlamaChainId> }) => {
  const { chainId, controllerAddress, marketType } = useMarketContext<LlamaChainId>()
  const network = networks[chainId]
  const {
    form,
    values,
    params,
    isPending,
    isDisabled,
    userAddress,
    onSubmit,
    error,
    formErrors,
    borrowToken,
    collateralToken,
    isLoading,
    isApproved,
    requiredWalletAmount,
  } = useResetPositionForm({ networks })

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <ResetPositionInfoList
          params={params}
          values={values}
          tokens={{ collateralToken, borrowToken }}
          controllerAddress={controllerAddress}
          marketType={marketType}
        />
      }
    >
      <Stack sx={{ gap: Spacing.xs }}>
        <LoanFormTokenInput
          label={t`Converted collateral`}
          token={borrowToken}
          blockchainId={network.blockchainId}
          name="convertedBorrowed"
          // LoanFormTokenInput expects a form with the value, but in this case the value is computed.
          form={{ values: { convertedBorrowed: params.convertedBorrowed }, formState: form.formState, update: noop }}
          message={t`Amount of converted collateral used to reset the position`}
          testId="reset-position-input-converted-borrowed"
          network={network}
          hideBalance
          disabled
        />

        <LoanFormTokenInput
          label={t`Add from wallet`}
          token={borrowToken}
          blockchainId={network.blockchainId}
          name="userBorrowed"
          relatedFields={['maxBorrowed', 'minBorrowed', 'maxTotalBorrowed']}
          form={form}
          message={t`Increase amount to push future liquidation threshold lower${requiredWalletAmount ? `\nMinimum from wallet: ${requiredWalletAmount} ${borrowToken?.symbol ?? ''}` : ''}`}
          testId="reset-position-input-user-borrowed"
          network={network}
        />
      </Stack>

      <EvmFormButton
        pending={isPending}
        loading={isLoading}
        disabled={isDisabled}
        label={[isApproved.data === false && t`Approve`, t`Reset position`]}
        testId="reset-position-submit-button"
      />

      <FormAlerts
        error={error}
        formErrors={formErrors}
        handledErrors={['convertedBorrowed', 'userBorrowed', 'maxBorrowed', 'maxTotalBorrowed', 'minBorrowed']}
        userAddress={userAddress}
      />
    </Form>
  )
}
