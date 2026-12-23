import { getSlippageType } from '@/dex/components/PagePool/utils'
import { usePoolContext } from '@/dex/features/pool-context'
import { useSwapEstimateGas } from '@/dex/queries/swap/swap-estimate-gas.query'
import { maybe } from '@primitives/objects.utils'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { calculateMinimumReceived } from '@ui/features/pool-forms/swap/swap.utils'
import { mapQuery } from '@ui/features/queries/util'
import type { useSwapForm } from '../hooks/useSwapForm'

export const SwapActionInfoList = ({
  form,
  exchangeRate,
  expectedOutput,
  priceImpact,
  fromSymbol,
  toSymbol,
  userAddress,
}: ReturnType<typeof useSwapForm>) => {
  const { slippage, decimals, toIndex } = form.params
  return (
    <PoolActionInfoList
      exchangeRate={exchangeRate}
      minimumReceived={[
        mapQuery(expectedOutput, output => ({
          amount: maybe(decimals?.[toIndex], precision => calculateMinimumReceived(output, slippage, precision)),
          symbol: toSymbol,
          isApproximate: false,
        })),
      ]}
      priceImpact={priceImpact}
      gas={useSwapEstimateGas(form.params)}
      form={form}
      slippageType={getSlippageType(usePoolContext().pool.data)}
      userAddress={userAddress}
      fromSymbol={fromSymbol}
      toSymbol={toSymbol}
    />
  )
}
