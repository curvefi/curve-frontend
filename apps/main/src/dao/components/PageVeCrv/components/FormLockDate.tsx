import { FieldDatePicker } from '@/dao/components/PageVeCrv/components/FieldDatePicker'
import { VeCrvActionInfo } from '@/dao/components/PageVeCrv/components/VeCrvActionInfo'
import { useExtendLockForm } from '@/dao/components/PageVeCrv/hooks/useExtendLockForm'
import { useExtendLockGasEstimate } from '@/dao/components/PageVeCrv/queries/extend-lock-estimate-gas.query'
import type { ChainId } from '@/dao/types/dao.types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { AlertBox } from '@legacy-ui/AlertBox'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const FormLockDate = ({ chainId }: { chainId: ChainId }) => {
  const {
    form,
    currentUnlockUtcTime,
    minUtcDate,
    maxUtcDate,
    isMax,
    effectiveUnlockDateLabel,
    currentVeCrv,
    futureVeCrv,
    isPending,
    userAddress,
    error,
    onSubmit,
    updateUnlockDate,
    selectQuickDate,
  } = useExtendLockForm({ chainId })
  const isOpen = form.isTouched('utcDate')

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <VeCrvActionInfo
          currentVeCrv={q(currentVeCrv)}
          futureVeCrv={futureVeCrv}
          gas={q(useExtendLockGasEstimate(form.params, isOpen))}
          isOpen={isOpen}
        />
      }
    >
      <FieldDatePicker
        form={form}
        id="adjust-date-date-picker"
        currentUnlockUtcTime={currentUnlockUtcTime}
        isMax={isMax}
        minUtcDate={minUtcDate}
        maxUtcDate={maxUtcDate}
        effectiveUnlockDateLabel={effectiveUnlockDateLabel}
        handleInputEstimatedUnlockedDays={updateUnlockDate}
        handleQuickActionClick={selectQuickDate}
      />
      {isMax && <AlertBox alertType="info">{t`You have reached the maximum locked date.`}</AlertBox>}
      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['utcDate', 'days', 'minUnlockDate', 'maxUnlockDate']}
        userAddress={userAddress}
      />
      <EvmFormButton
        pending={isPending}
        loading={form.isLoading}
        disabled={form.isDisabled}
        label={t`Increase Lock`}
        testId="extend-lock-submit-button"
        connectWalletTestId="vecrv-extend-lock-form"
      />
    </Form>
  )
}
