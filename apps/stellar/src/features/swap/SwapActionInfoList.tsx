import { useGasEstimation } from '@/stellar/lib/gas'
import { STELLAR_SLIPPAGE_TYPE } from '@/stellar/lib/pool.constants'
import { useSwapSimulation } from '@/stellar/queries/swap/swap-simulation.query'
import { maybe } from '@primitives/objects.utils'
import { PoolActionInfoList } from '@ui/features/pool-forms/PoolActionInfoList'
import { calculateMinimumReceived } from '@ui/features/pool-forms/swap/swap.utils'
import { mapQuery } from '@ui/features/queries/util'
import type { useSwapForm } from './useSwapForm'

export const SwapActionInfoList = ({
  form: { params },
  inputAmount,
  expectedOutput,
  exchangeRate,
  priceImpact,
  fromSymbol,
  toSymbol,
  userAddress,
  onSlippageChange,
}: ReturnType<typeof useSwapForm>) => {
  const { slippage, toIndex, decimals } = params
  const minimum = mapQuery(expectedOutput, value =>
    maybe(decimals?.[toIndex], precision => calculateMinimumReceived(value, slippage, precision)),
  )
  const simulation = useSwapSimulation({ ...params, inputAmount, expectedOutput })

  return (
    <PoolActionInfoList
      slippageType={STELLAR_SLIPPAGE_TYPE}
      exchangeRate={exchangeRate}
      minimumReceived={[mapQuery(minimum, amount => ({ amount, symbol: toSymbol, isApproximate: false }))]}
      priceImpact={priceImpact}
      gas={useGasEstimation(params, simulation)}
      slippage={slippage}
      onSlippageChange={onSlippageChange}
      userAddress={userAddress}
      fromSymbol={fromSymbol}
      toSymbol={toSymbol}
    />
  )
}
