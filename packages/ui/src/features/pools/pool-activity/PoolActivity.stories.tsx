import type { PoolActivityEvent, PoolLiquidityEventType, V2PoolDetails } from '@curvefi/prices-api/pools'
import { fromDate } from '@curvefi/prices-api/timestamp'
import { oneAddress, oneTx } from '@cy/support/generators'
import { evmAddressDisplay } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { constQ } from '@ui/features/queries/util'
import { ActivityStoryProviders, ActivityStoryTable } from '@ui/features/tables/activity-table/ActivityTable.stories'
import { toActivityRow } from './hooks/usePoolActivity'

const token = (symbol: string, address: Address, poolIndex: number, eventIndex = poolIndex) => ({
  symbol,
  address,
  poolIndex,
  eventIndex,
})

const usdt = token('USDT', '0xdAC17F958D2ee523a2206206994597C13D831ec7', 0)
const wbtc = token('WBTC', '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', 1)
const weth = token('WETH', '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', 2)

const transaction = (minutesAgo: number) => ({
  time: fromDate(new Date(Date.now() - minutesAgo * 60_000)),
  blockNumber: 26615700 - minutesAgo * 5,
  txHash: oneTx(),
})

const liquidity = (liquidityEventType: PoolLiquidityEventType, tokenAmounts: number[], provider = oneAddress()) =>
  ({ kind: 'liquidity', liquidityEventType, tokenAmounts, provider }) as const

const swap = {
  kind: 'trade',
  soldId: 0,
  boughtId: 2,
  tokenSold: usdt,
  tokenBought: weth,
  tokensSold: 1465,
  tokensBought: 1,
  tokensSoldUsd: 1465,
  tokensBoughtUsd: 1463,
  price: 1465,
  buyer: oneAddress(),
} as const

const sharedTx = transaction(10)
const tricryptoEvents: PoolActivityEvent[] = [
  { ...transaction(1), amountUsd: null, eventData: { ...swap, tokensSoldUsd: null, tokensBoughtUsd: null } },
  { ...sharedTx, amountUsd: 1464, eventData: swap },
  { ...sharedTx, amountUsd: 1463, eventData: liquidity('AddLiquidity', [0, 0, 1], swap.buyer) },
  { ...transaction(30), amountUsd: 2999.48, eventData: liquidity('RemoveLiquidity', [999.79, 0.02088547, 0.68408]) },
  { ...transaction(60), amountUsd: 2194.5, eventData: liquidity('RemoveLiquidityOne', [0, 0, 1.5]) },
  { ...transaction(90), amountUsd: 1365.75, eventData: liquidity('RemoveLiquidityImbalance', [1000, 0, 0.25]) },
  { ...transaction(120), amountUsd: 0, eventData: liquidity('RemoveLiquidityOne', [0, 0, 0]) },
  {
    ...transaction(150),
    txHash: null,
    amountUsd: null,
    eventData: { kind: 'liquidity', liquidityEventType: null, tokenAmounts: null, provider: oneAddress() },
  },
]

const activityTable = (coins: V2PoolDetails['coins'], events: PoolActivityEvent[]) => (
  <ActivityStoryTable
    query={constQ(events.map(event => toActivityRow(event, coins)))}
    meta={{ chainId: Chain.Ethereum, blockchainId: 'ethereum', addressDisplay: evmAddressDisplay }}
    emptyTitle="No pool activity found."
    errorTitle="Could not load pool activity."
  />
)

const meta: Meta = {
  title: 'DEX/Features/PoolActivity',
  decorators: [
    Story => (
      <ActivityStoryProviders>
        <Story />
      </ActivityStoryProviders>
    ),
  ],
  parameters: { layout: 'padded' },
}

export default meta

/** Swaps and liquidity events for Tricrypto2 (0xd51a44d3fae010294c616388b506acda1bfaae46). */
export const DexPoolActivity: StoryObj<typeof meta> = {
  render: () => activityTable([usdt, wbtc, weth], tricryptoEvents),
}

const frax = token('FRAX', '0x853d955aCEf822Db058eb8505911ED77F175b99e', 0)
const threeCrv = token('3Crv', '0x6c3F90f043a72FA612cbac8115EE7e52BDe6E490', 1)
const dai = token('DAI', '0x6B175474E89094C44Da98b954EedeAC495271d0F', 2, 1)
const metapoolEvents: PoolActivityEvent[] = [
  {
    ...transaction(5),
    amountUsd: 121.51,
    eventData: {
      kind: 'trade',
      soldId: 0,
      boughtId: 1,
      tokenSold: frax,
      tokenBought: dai,
      tokensSold: 122.309,
      tokensBought: 121.501,
      tokensSoldUsd: 121.52,
      tokensBoughtUsd: 121.5,
      price: 1.00665,
      buyer: oneAddress(),
    },
  },
  { ...transaction(15), amountUsd: 0.36, eventData: liquidity('RemoveLiquidityOne', [0, 0.3493]) },
]

/** Index 1 refers to DAI in the underlying swap and 3Crv in the withdrawal. */
export const MetapoolActivity: StoryObj<typeof meta> = {
  render: () => activityTable([frax, threeCrv, dai], metapoolEvents),
}
