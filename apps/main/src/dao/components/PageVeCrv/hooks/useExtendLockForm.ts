import { useCallback } from 'react'
import { useConnection } from 'wagmi'
import { useExtendLockMutation } from '@/dao/components/PageVeCrv/mutations/extend-lock.mutation'
import type { ExtendLockComputed, ExtendLockFormValues } from '@/dao/components/PageVeCrv/queries/extend-lock.types'
import { extendLockFormValidationSuite } from '@/dao/components/PageVeCrv/queries/extend-lock.validation'
import {
  calcUnlockTime,
  calculateVeCrv,
  getDateValueTimestamp,
  getExtendQuickDateUpdate,
  getEffectiveUnlockDateLabel,
  getRemainingLockedDays,
  getUnlockDateUpdate,
} from '@/dao/components/PageVeCrv/utils/vecrv-calculations'
import {
  invalidateVeCrvQueries,
  useLockerLockedAmountAndUnlockTime,
  useLockerVeCrv,
} from '@/dao/entities/locker-vecrv-info'
import { toCalendarDate } from '@/dao/utils/utilsDates'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { dayjs } from '@evm-ui/utils/dayjs'
import { VECRV_MAX_LOCK_DAYS } from '@evm-ui/utils/vecrv'
import type { DateValue } from '@internationalized/date'
import { assert, maybe } from '@primitives/objects.utils'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { mapQuery } from '@ui/features/queries/util'
import { DAYS_PER_WEEK } from '@ui/lib/time'

const defaultValues: ExtendLockFormValues = { utcDate: null, days: 0 }

export const useExtendLockForm = ({ chainId }: { chainId: number }) => {
  const { curveApi } = useCurve()
  const { address: userAddress } = useConnection()
  const inputs = useFormValues({ defaultValues, context: { chainId, userAddress } })
  const { values, update, params } = inputs
  const lockedAmountAndUnlockTime = useLockerLockedAmountAndUnlockTime(params)
  const currentVeCrv = useLockerVeCrv(params)

  const currentUnlockTime = lockedAmountAndUnlockTime.data?.unlockTime
  const currentDate = new Date(lockedAmountAndUnlockTime.dataUpdatedAt)
  const currentUnlockUtcTime = maybe(currentUnlockTime, unlockTime => dayjs.utc(unlockTime)) ?? null
  const minUtcDate = currentUnlockUtcTime?.add(1, 'week') ?? null
  const currentUtcDate = dayjs.utc(currentDate)
  const remainingLockedDays = getRemainingLockedDays(currentUnlockUtcTime, currentUtcDate)
  const maxDays = maybe(remainingLockedDays, remainingLockedDays => VECRV_MAX_LOCK_DAYS - remainingLockedDays)
  const maxUnlockTime = calcUnlockTime({ curveApi, days: maxDays, unlockTime: currentUnlockTime })
  const maxUtcDate = maybe(maxUnlockTime, unlockTime => dayjs.utc(unlockTime)) ?? null

  const isMax = maybe(maxDays, maxDays => maxDays < DAYS_PER_WEEK)
  const updateUnlockDate = (unlockDate: DateValue) =>
    currentUnlockUtcTime && update(getUnlockDateUpdate(unlockDate, currentUnlockUtcTime))

  const {
    onSubmit: onSubmitExtend,
    error,
    isPending,
  } = useExtendLockMutation({
    chainId,
    onReset: inputs.reset,
    syncWithChain: useCallback(() => invalidateVeCrvQueries({ chainId, userAddress }), [chainId, userAddress]),
  })

  const form = useFormValidation<ExtendLockFormValues, typeof inputs.context, ExtendLockComputed>({
    inputs,
    validation: extendLockFormValidationSuite,
    computed: {
      minUnlockDate: mapQuery(lockedAmountAndUnlockTime, () => maybe(minUtcDate, toCalendarDate)),
      maxUnlockDate: mapQuery(lockedAmountAndUnlockTime, () => maybe(maxUtcDate, toCalendarDate)),
    },
    isSubmitting: isPending,
    disabled: !userAddress || isMax,
  })

  return {
    form,
    currentUnlockUtcTime,
    minUtcDate,
    maxUtcDate,
    isMax,
    currentVeCrv,
    futureVeCrv: mapQuery(lockedAmountAndUnlockTime, ({ lockedAmount }) =>
      calculateVeCrv({ curveApi, lockedAmount, unlockTime: maybe(values.utcDate, getDateValueTimestamp) }),
    ),
    effectiveUnlockDateLabel: getEffectiveUnlockDateLabel({
      selectedDate: values.utcDate,
      unlockTime: calcUnlockTime({ curveApi, days: values.days, unlockTime: currentUnlockTime }),
    }),
    isPending,
    userAddress,
    error,
    onSubmit: form.handleSubmit(onSubmitExtend),
    updateUnlockDate,
    selectQuickDate: (value: number | undefined, unit: dayjs.ManipulateType | undefined) => {
      const { utcDate, quickActionValue, days } = getExtendQuickDateUpdate({
        curveApi: assert(curveApi, 'Curve API is required to select an unlock date'),
        currentDate,
        currentUnlockTime,
        currentUnlockUtcTime,
        maxUtcDate,
        value,
        unit,
      })
      update({ utcDate, days })
      return quickActionValue
    },
  }
}
