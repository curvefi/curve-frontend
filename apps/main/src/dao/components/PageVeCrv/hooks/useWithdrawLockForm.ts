import { useCallback } from 'react'
import { useConnection } from 'wagmi'
import { useWithdrawLockMutation } from '@/dao/components/PageVeCrv/mutations/withdraw-lock.mutation'
import type { WithdrawLockComputed } from '@/dao/components/PageVeCrv/queries/withdraw-lock.types'
import { UNLOCK_DATE_REFRESH } from '@/dao/components/PageVeCrv/utils/vecrv-calculations'
import { invalidateVeCrvQueries, useLockerLockedAmountAndUnlockTime } from '@/dao/entities/locker-vecrv-info'
import { getIsLockExpired } from '@evm-ui/utils/vecrv'
import { maybe } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery } from '@ui/features/queries/util'
import { useCurrentDate } from '@ui/hooks/useCurrentDate'
import { EmptyValidationSuite } from '@ui/lib/validation/lib'

export const useWithdrawLockForm = ({ chainId }: { chainId: number }) => {
  const { address: userAddress } = useConnection()
  const currentDate = useCurrentDate(UNLOCK_DATE_REFRESH)
  const inputs = useFormValues({ defaultValues: {}, context: { chainId, userAddress, currentDate } })
  const lockedAmountAndUnlockTime = useLockerLockedAmountAndUnlockTime(inputs.params)
  const canUnlock = maybe(lockedAmountAndUnlockTime.data, ({ lockedAmount, unlockTime }) =>
    getIsLockExpired(lockedAmount, unlockTime, currentDate),
  )

  const {
    onSubmit: onSubmitWithdraw,
    error,
    isPending,
  } = useWithdrawLockMutation({
    chainId,
    userAddress,
    currentDate,
    onReset: inputs.reset,
    syncWithChain: useCallback(() => invalidateVeCrvQueries({ chainId, userAddress }), [chainId, userAddress]),
  })

  const form = useFormValidation<object, typeof inputs.context, WithdrawLockComputed, 'root'>({
    inputs,
    validation: EmptyValidationSuite,
    computed: {
      lockedAmount: mapQuery(lockedAmountAndUnlockTime, l => l.lockedAmount),
      unlockTime: mapQuery(lockedAmountAndUnlockTime, l => l.unlockTime),
    },
    isSubmitting: isPending,
    disabled: !userAddress || !canUnlock,
  })

  return { form, canUnlock, isPending, userAddress, error, onSubmit: form.handleSubmit(onSubmitWithdraw) }
}
