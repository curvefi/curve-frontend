import { isEqual } from 'lodash'
import { useMemo, useState } from 'react'
import { maybe } from '@primitives/objects.utils'
import type { LiquidityPair } from '@ui/features/pools/liquidity-density/types'

export const useLiquidityPair = (coins: string[] | undefined) => {
  // Default to pricing the second coin in the first.
  const [selectedPair, setSelectedPair] = useState<LiquidityPair>([1, 0])
  const pairs = useMemo(
    () =>
      coins?.flatMap((inputSymbol, inputCoin) =>
        coins
          .map((outputSymbol, outputCoin) => ({
            key: `${inputCoin}:${outputCoin}`,
            pair: [inputCoin, outputCoin] satisfies LiquidityPair,
            inputSymbol,
            outputSymbol,
          }))
          .filter(({ pair: [inputCoin, outputCoin] }) => inputCoin !== outputCoin),
      ) ?? [],
    [coins],
  )
  const {
    key,
    pair = selectedPair,
    inputSymbol,
    outputSymbol,
  } = pairs.find(({ pair }) => isEqual(pair, selectedPair)) ?? pairs[0] ?? {}

  return {
    pair,
    inputSymbol,
    outputSymbol,
    selectProps: {
      options: pairs.map(({ key, inputSymbol, outputSymbol }) => ({
        value: key,
        label: `${inputSymbol} / ${outputSymbol}`,
      })),
      activeOption: key,
      setActiveOption: (key: string) =>
        maybe(
          pairs.find(p => p.key === key),
          p => setSelectedPair(p.pair),
        ),
    },
  }
}
