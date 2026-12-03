import { isEqual } from 'lodash'
import { useMemo } from 'react'
import type { LiquidityPair } from '../types'

export const useLiquidityPair = (coins: string[] | undefined, selectedPair: LiquidityPair) => {
  const pairs = useMemo(
    () =>
      coins?.flatMap((inputSymbol, inputCoin) =>
        coins
          .map((outputSymbol, outputCoin) => ({
            key: [inputCoin, outputCoin].join(':'),
            pair: [inputCoin, outputCoin] satisfies LiquidityPair,
            inputSymbol,
            outputSymbol,
          }))
          .filter(({ pair: [inputCoin, outputCoin] }) => inputCoin !== outputCoin),
      ) ?? [],
    [coins],
  )
  const { inputSymbol, outputSymbol } = pairs.find(({ pair }) => isEqual(pair, selectedPair)) ?? pairs[0] ?? {}

  return { pairs, inputSymbol, outputSymbol }
}
