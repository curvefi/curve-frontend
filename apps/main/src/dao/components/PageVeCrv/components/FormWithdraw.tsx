import { styled } from 'styled-components'
import { Countdown } from '@/dao/components/Countdown'
import { VeCrvActionInfo } from '@/dao/components/PageVeCrv/components/VeCrvActionInfo'
import { useWithdrawLockForm } from '@/dao/components/PageVeCrv/hooks/useWithdrawLockForm'
import { useWithdrawLockGasEstimate } from '@/dao/components/PageVeCrv/queries/withdraw-lock-estimate-gas.query'
import type { ChainId } from '@/dao/types/dao.types'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import { AlertBox } from '@legacy-ui/AlertBox'
import { Box } from '@legacy-ui/Box'
import { formatNumber } from '@primitives/number.utils'
import { Form } from '@ui/features/forms/components/Form'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { q } from '@ui/features/queries/util'
import { amount } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'
import { MILLISECONDS_PER_SECOND } from '@ui/lib/time'

export const FormWithdraw = ({ chainId }: { chainId: ChainId }) => {
  const { form, canUnlock, isPending, userAddress, error, onSubmit } = useWithdrawLockForm({ chainId })
  const { lockedAmount, unlockTime } = form.params
  const isOpen = !!canUnlock
  return (
    <Form
      onSubmit={onSubmit}
      footer={<VeCrvActionInfo gas={q(useWithdrawLockGasEstimate(form.params, isOpen))} isOpen={isOpen} />}
    >
      <WithdrawInfo display="flex" flexDirection="column" flexGap="var(--spacing-1)">
        <Box display="flex" flexAlignItems="center" flexJustifyContent="space-between">
          <p>{t`CRV Locked`}:</p>
          <RowParagraph>{formatNumber(amount(lockedAmount), { abbreviate: false, fallback: '-' })}</RowParagraph>
        </Box>
        <Box display="flex" flexAlignItems="center" flexJustifyContent="space-between">
          <p>{t`Unlock Time`}:</p>
          <RowParagraph>{unlockTime ? new Date(unlockTime).toLocaleString() : '-'}</RowParagraph>
        </Box>
      </WithdrawInfo>

      {canUnlock === false && (
        <AlertBox alertType="info" data-testid="withdraw-lock-countdown">
          {t`Your CRV unlocks in:`}
          {unlockTime && <StyledCountdown endDate={unlockTime / MILLISECONDS_PER_SECOND} />}
        </AlertBox>
      )}
      <FormAlerts
        error={error}
        formErrors={form.formState.visibleErrors}
        handledErrors={[]}
        userAddress={userAddress}
      />
      <EvmFormButton
        pending={isPending}
        loading={form.isLoading}
        disabled={form.isDisabled}
        label={t`Withdraw`}
        testId="withdraw-lock-submit-button"
        connectWalletTestId="vecrv-withdraw-lock-form"
      />
    </Form>
  )
}

const WithdrawInfo = styled(Box)`
  p {
    font-size: var(--font-size-2);
  }
`

const RowParagraph = styled.p`
  font-weight: var(--bold);
`

const StyledCountdown = styled(Countdown)`
  margin-left: var(--spacing-2);
`
