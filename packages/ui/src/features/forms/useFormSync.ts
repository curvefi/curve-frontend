import { useEffect } from 'react'
import { useShallowData } from '@ui/hooks/useShallowData'
import type { FormValues } from './useFormValues'

/**
 * Syncs supplied fields when they change or the form resets, while enabled. Omitted fields are left unchanged.
 */
export function useFormSync<T extends object>(
  { update, resetVersion }: Pick<FormValues<T>, 'update' | 'resetVersion'>,
  values: Partial<T>,
  enabled = true,
) {
  const stableValues = useShallowData(values)
  useEffect(() => {
    if (enabled) update(stableValues, { mode: 'automatic' })
  }, [enabled, update, stableValues, resetVersion])
}
