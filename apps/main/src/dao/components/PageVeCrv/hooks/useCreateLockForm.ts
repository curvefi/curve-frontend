import { useCallback } from 'react'
import { useConnection } from 'wagmi'
import { useCreateLockMutation } from '@/dao/components/PageVeCrv/mutations/create-lock.mutation'
import { useCreateLockIsApproved } from '@/dao/components/PageVeCrv/queries/create-lock-approved.query'
import type { CreateLockComputed, CreateLockFormValues } from '@/dao/components/PageVeCrv/queries/create-lock.types'
import { createLockFormValidationSuite } from '@/dao/components/PageVeCrv/queries/create-lock.validation'
import {
  calcUnlockTime,
  calculateVeCrv,
  getCreateLockDates,
  getCreateQuickDateUpdate,
  getDateValueTimestamp,
  getEffectiveUnlockDateLabel,
  getUnlockDateUpdate,
} from '@/dao/components/PageVeCrv/utils/vecrv-calculations'
import { invalidateVeCrvQueries, useLockerCrv } from '@/dao/entities/locker-vecrv-info'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { dayjs } from '@evm-ui/utils/dayjs'
import type { DateValue } from '@internationalized/date'
import { assert, maybe } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { constQ, q } from '@ui/features/queries/util'
import { useCurrentDate } from '@ui/hooks/useCurrentDate'

const defaultValues: CreateLockFormValues = { lockedAmount: undefined, utcDate: null, days: 0 }

export const useCreateLockForm = ({ chainId }: { chainId: number }) => {
  const { curveApi } = useCurve()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues({ defaultValues, context: { chainId, userAddress } })
  const { values, params, update } = inputs
  const maxLockedAmount = useLockerCrv(params)
  const isApproved = useCreateLockIsApproved(params)

  const { currentUtcDate, currentUtcDay, minUtcDate, maxUtcDate } = getCreateLockDates(useCurrentDate())

  const updateUnlockDate = useCallback(
    (unlockDate: DateValue) => {
      update(getUnlockDateUpdate(unlockDate, currentUtcDay))
    },
    [currentUtcDay, update],
  )

  const {
    onSubmit: onSubmitCreate,
    error: createError,
    isPending,
  } = useCreateLockMutation({
    chainId,
    userAddress,
    onReset: inputs.reset,
    syncWithChain: () => invalidateVeCrvQueries({ chainId, userAddress }),
  })

  const form = useFormValidation<CreateLockFormValues, typeof inputs.context, CreateLockComputed>({
    inputs,
    validation: createLockFormValidationSuite,
    computed: { maxLockedAmount },
    isSubmitting: isPending,
    disabled: !userAddress,
  })

  return {
    form,
    maxLockedAmount: q(maxLockedAmount),
    currentUtcDate,
    minUtcDate,
    maxUtcDate,
    futureVeCrv: constQ(
      calculateVeCrv({
        curveApi,
        lockedAmount: values.lockedAmount,
        unlockTime: maybe(values.utcDate, getDateValueTimestamp),
      }),
    ),
    effectiveUnlockDateLabel: getEffectiveUnlockDateLabel({
      selectedDate: values.utcDate,
      unlockTime: calcUnlockTime({ curveApi, days: values.days, unlockTime: undefined }),
    }),
    isApproved,
    isPending,
    userAddress,
    error: createError ?? form.error,
    onSubmit: form.handleSubmit(onSubmitCreate),
    updateUnlockDate,
    selectQuickDate: useCallback(
      (value: number | undefined, unit: dayjs.ManipulateType | undefined) => {
        const { utcDate, quickActionValue, days } = getCreateQuickDateUpdate({
          curveApi: assert(curveApi, 'Curve API is required to select an unlock date'),
          currentUtcDay,
          maxUtcDate,
          value,
          unit,
        })
        update({ utcDate, days })
        return quickActionValue
      },
      [curveApi, currentUtcDay, maxUtcDate, update],
    ),
  }
}
