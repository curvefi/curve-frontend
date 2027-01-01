import type { useCreateLockForm } from '@/dao/components/PageVeCrv/hooks/useCreateLockForm'
import type { useIncreaseLockForm } from '@/dao/components/PageVeCrv/hooks/useIncreaseLockForm'
import { MAINNET_CRV } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { notFalsy } from '@primitives/objects.utils'
import { TokenLabel } from '@ui/components/TokenLabel'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const FieldLockedAmount = ({
  form,
  maxLockedAmount,
  currentLockedAmount,
}: {
  form: ReturnType<typeof useCreateLockForm | typeof useIncreaseLockForm>['form']
  maxLockedAmount: QueryProp<Decimal>
  currentLockedAmount?: Decimal
}) => (
  <FormTokenInput
    form={form}
    name="lockedAmount"
    disabled={form.formState.isSubmitting}
    relatedFields={notFalsy(maxLockedAmount.data !== undefined && 'maxLockedAmount')}
    message={currentLockedAmount && t`CRV Locked: ${currentLockedAmount}`}
    onBalance={lockedAmount => form.update({ lockedAmount })}
    walletBalance={{ balance: maxLockedAmount, symbol: 'CRV' }}
    tokenSelector={
      <TokenLabel blockchainId={MAINNET_CRV.blockchainId} token={MAINNET_CRV} label={MAINNET_CRV.symbol} size="lg" />
    }
  />
)
