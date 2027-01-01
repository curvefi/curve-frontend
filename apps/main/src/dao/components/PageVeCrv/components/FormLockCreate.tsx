import { FieldDatePicker } from '@/dao/components/PageVeCrv/components/FieldDatePicker'
import { FieldLockedAmount } from '@/dao/components/PageVeCrv/components/FieldLockedAmount'
import { VeCrvActionInfo } from '@/dao/components/PageVeCrv/components/VeCrvActionInfo'
import { useCreateLockForm } from '@/dao/components/PageVeCrv/hooks/useCreateLockForm'
import { useCreateLockGasEstimate } from '@/dao/components/PageVeCrv/queries/create-lock-estimate-gas.query'
import type { ChainId } from '@/dao/types/dao.types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const FormLockCreate = ({ chainId }: { chainId: ChainId }) => {
  const {
    form,
    maxLockedAmount,
    currentUtcDate,
    minUtcDate,
    maxUtcDate,
    futureVeCrv,
    isApproved,
    isPending,
    userAddress,
    error,
    onSubmit,
    effectiveUnlockDateLabel,
    updateUnlockDate,
    selectQuickDate,
  } = useCreateLockForm({ chainId })

  const isOpen = form.isTouched('lockedAmount', 'utcDate')

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <VeCrvActionInfo
          futureVeCrv={futureVeCrv}
          gas={q(useCreateLockGasEstimate(form.params, isOpen))}
          isApproved={isApproved.data}
          isOpen={isOpen}
        />
      }
    >
      <FieldLockedAmount form={form} maxLockedAmount={maxLockedAmount} />
      <FieldDatePicker
        form={form}
        id="create-date-picker"
        noCurrentLock
        currentUnlockUtcTime={currentUtcDate}
        minUtcDate={minUtcDate}
        maxUtcDate={maxUtcDate}
        effectiveUnlockDateLabel={effectiveUnlockDateLabel}
        handleInputEstimatedUnlockedDays={updateUnlockDate}
        handleQuickActionClick={selectQuickDate}
      />
      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['lockedAmount', 'maxLockedAmount', 'utcDate', 'days']}
        userAddress={userAddress}
      />
      <EvmFormButton
        pending={isPending}
        loading={form.isLoading || isApproved.isLoading}
        disabled={form.isDisabled}
        label={[isApproved.data === false && t`Approve`, t`Create Lock`]}
        testId="create-lock-submit-button"
        connectWalletTestId="vecrv-create-lock-form"
      />
    </Form>
  )
}
