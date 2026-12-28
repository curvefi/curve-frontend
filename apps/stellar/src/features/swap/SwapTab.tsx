import type { PoolQuery } from '@/stellar/queries/query-types'
import { SwapForm } from '@ui/features/pool-forms/swap/SwapForm'
import { SwapActionInfoList } from './SwapActionInfoList'
import { useSwapForm } from './useSwapForm'

export const SwapTab = (params: PoolQuery) => {
  const result = useSwapForm(params)
  return <SwapForm {...result} footer={<SwapActionInfoList {...result} />} />
}
