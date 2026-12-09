import { useMemo, useState } from 'react'
import { ChartSelect } from '@ui/features/charts/ChartSelect'
import { ALL_CHAINS } from '../series'

/** Chain filter for charts stacked by chain; analytics ignores the header network, so each chart picks its own. */
export function useChainPicker(chains: string[] | undefined, isLoading: boolean) {
  const [chain, setChain] = useState(ALL_CHAINS)
  const options = useMemo(() => [ALL_CHAINS, ...new Set(chains)], [chains])
  return {
    chain,
    picker: (
      <ChartSelect
        options={options.map(value => ({ value, label: value }))}
        activeOption={chain}
        setActiveOption={setChain}
        isLoading={isLoading}
      />
    ),
  }
}
