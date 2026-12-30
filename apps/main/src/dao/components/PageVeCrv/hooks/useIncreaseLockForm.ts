import { useCallback } from 'react'
import { useConnection } from 'wagmi'
import { useIncreaseLockMutation } from '@/dao/components/PageVeCrv/mutations/increase-lock.mutation'
import { useIncreaseLockIsApproved } from '@/dao/components/PageVeCrv/queries/increase-lock-approved.query'
import type {
  IncreaseLockComputed,
  IncreaseLockFormValues,
} from '@/dao/components/PageVeCrv/queries/increase-lock.types'
import { increaseLockFormValidationSuite } from '@/dao/components/PageVeCrv/queries/increase-lock.validation'
import {
  invalidateVeCrvQueries,
  useLockerCrv,
  useLockerLockedAmountAndUnlockTime,
  useLockerVeCrv,
} from '@/dao/entities/locker-vecrv-info'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { maybes } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery, q } from '@ui/features/queries/util'
import { decimalSum } from '@ui/lib/decimal'
import { MILLISECONDS_PER_SECOND } from '@ui/lib/time'
import { calculateVeCrv } from '../utils/vecrv-calculations'

const defaultValues: IncreaseLockFormValues = { lockedAmount: undefined }

export const useIncreaseLockForm = ({ chainId }: { chainId: number }) => {
  const { curveApi } = useCurve()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues({ defaultValues, context: { chainId, userAddress } })
  const { values, params } = inputs
  const maxLockedAmount = useLockerCrv(params)
  const currentLock = useLockerLockedAmountAndUnlockTime(params)
  const currentVeCrv = useLockerVeCrv(params)
  const isApproved = useIncreaseLockIsApproved(params)

  const {
    onSubmit: onSubmitIncrease,
    error,
    isPending,
  } = useIncreaseLockMutation({
    chainId,
    userAddress,
    onReset: inputs.reset,
    syncWithChain: useCallback(
      async () => await invalidateVeCrvQueries({ chainId, userAddress }),
      [chainId, userAddress],
    ),
  })

  const form = useFormValidation<IncreaseLockFormValues, typeof inputs.context, IncreaseLockComputed>({
    inputs,
    validation: increaseLockFormValidationSuite,
    computed: { maxLockedAmount },
    isSubmitting: isPending,
    disabled: !userAddress,
  })

  return {
    form,
    maxLockedAmount: q(maxLockedAmount),
    currentLockedAmount: currentLock.data?.lockedAmount,
    currentVeCrv,
    futureVeCrv: mapQuery(currentLock, ({ lockedAmount, unlockTime }) =>
      calculateVeCrv({
        curveApi,
        lockedAmount: maybes([values.lockedAmount, lockedAmount], decimalSum),
        unlockTime: Math.floor(unlockTime / MILLISECONDS_PER_SECOND),
      }),
    ),
    isApproved,
    isPending,
    userAddress,
    error: error ?? form.error,
    onSubmit: form.handleSubmit(onSubmitIncrease),
  }
}
