import { FieldLockedAmount } from '@/dao/components/PageVeCrv/components/FieldLockedAmount'
import { VeCrvActionInfo } from '@/dao/components/PageVeCrv/components/VeCrvActionInfo'
import { useIncreaseLockForm } from '@/dao/components/PageVeCrv/hooks/useIncreaseLockForm'
import { useIncreaseLockGasEstimate } from '@/dao/components/PageVeCrv/queries/increase-lock-estimate-gas.query'
import type { ChainId } from '@/dao/types/dao.types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const FormLockCrv = ({ chainId }: { chainId: ChainId }) => {
  const {
    form,
    maxLockedAmount,
    currentLockedAmount,
    currentVeCrv,
    futureVeCrv,
    isApproved,
    isPending,
    userAddress,
    error,
    onSubmit,
  } = useIncreaseLockForm({ chainId })

  const isOpen = form.isTouched('lockedAmount')
  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <VeCrvActionInfo
          currentVeCrv={q(currentVeCrv)}
          futureVeCrv={futureVeCrv}
          gas={q(useIncreaseLockGasEstimate(form.params, isOpen))}
          isApproved={isApproved.data}
          isOpen={isOpen}
        />
      }
    >
      <FieldLockedAmount form={form} maxLockedAmount={maxLockedAmount} currentLockedAmount={currentLockedAmount} />
      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={['lockedAmount', 'maxLockedAmount']}
        userAddress={userAddress}
      />
      <EvmFormButton
        pending={isPending}
        loading={form.isLoading || isApproved.isLoading}
        disabled={form.isDisabled}
        label={[isApproved.data === false && t`Approve`, t`Increase Lock Amount`]}
        testId="increase-lock-submit-button"
        connectWalletTestId="vecrv-increase-lock-form"
      />
    </Form>
  )
}
