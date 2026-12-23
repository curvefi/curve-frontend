import type { MarketActivityEvent } from '@curvefi/prices-api/lending'
import { fromDate } from '@curvefi/prices-api/timestamp'
import { oneAddress, oneTx } from '@cy/support/generators'
import { evmAddressDisplay } from '@evm-ui/utils'
import { Chain } from '@primitives/network.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { constQ } from '@ui/features/queries/util'
import { ActivityStoryProviders, ActivityStoryTable } from '@ui/features/tables/activity-table/ActivityTable.stories'
import { useIsMobile } from '@ui/hooks/useBreakpoints'
import { toActivityRow } from './hooks/useMarketActivity'

const collateralToken = { symbol: 'WETH', address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', decimals: 18 } as const
const borrowToken = { symbol: 'crvUSD', address: '0xf939E0A03FB07F59A73314E73794Be0E57ac1b4E', decimals: 18 } as const
const vaultToken = { symbol: 'Shares', address: '0x8fb1c7AEDcbBc1222325C39dd5c1D2d23420CAe3' } as const
const MOCK_USER = oneAddress()

const transaction = (minutesAgo: number, amountUsd: number | null = null) => ({
  timestamp: fromDate(new Date(Date.now() - minutesAgo * 60_000)),
  txHash: oneTx(),
  blockNumber: 26615700 - minutesAgo * 5,
  logIndex: 1,
  user: MOCK_USER,
  amountUsd,
})

const swap = {
  kind: 'llamma_trade',
  soldId: 0,
  boughtId: 1,
  tokenSold: borrowToken,
  tokenBought: collateralToken,
  amountSold: 1250,
  amountBought: 0.5,
  price: 2500,
  buyer: MOCK_USER,
} as const
const vault = { kind: 'vault_event', provider: MOCK_USER } as const
const collateral = { kind: 'collateral_event', isClosed: false, isPositionClosed: false, isNewPosition: false } as const
const borrow = {
  ...collateral,
  type: 'Borrow',
  collateralChange: 1.5,
  collateralChangeUsd: 3750,
  loanChange: 2500,
  loanChangeUsd: 2500,
} as const
const repay = { ...collateral, type: 'Repay', loanChange: -500, loanChangeUsd: -500 } as const
const zapEvent = {
  user: MOCK_USER,
  userCollateral: 0,
  userBorrowed: 0,
  userCollateralFromBorrowed: null,
  debt: null,
  leverageCollateral: null,
  stateCollateralUsed: null,
  borrowedFromStateCollateral: null,
  userCollateralUsed: null,
  borrowedFromUserCollateral: null,
}
const liquidationRepay = {
  ...repay,
  isClosed: true,
  isPositionClosed: true,
  collateralChange: -0.5,
  collateralChangeUsd: -1250,
  liquidation: { user: MOCK_USER, liquidator: oneAddress(), collateralReceived: 0.5, stablecoinReceived: 0, debt: 500 },
}

const sharedTx = transaction(10)
const events: MarketActivityEvent[] = [
  { ...transaction(1), eventData: swap },
  { ...transaction(2), eventData: { ...vault, deposit: { assets: 1500, shares: 1350000 }, withdrawal: null } },
  { ...transaction(3, 2500), eventData: { ...borrow, isNewPosition: true } },
  { ...transaction(4), eventData: { ...vault, withdrawal: { assets: 250, shares: 225000 }, deposit: null } },
  { ...transaction(5), eventData: { ...collateral, type: 'Borrow', collateralChange: 0.2, collateralChangeUsd: null } },
  {
    ...transaction(6, 750),
    eventData: { ...collateral, type: 'RemoveCollateral', collateralChange: -0.3, collateralChangeUsd: -750 },
  },
  {
    ...sharedTx,
    logIndex: 2,
    amountUsd: 2500,
    eventData: {
      ...borrow,
      leverage: { ...zapEvent, eventType: 'Deposit', userCollateral: 1, debt: 2500, leverageCollateral: 0.5 },
    },
  },
  { ...sharedTx, eventData: { ...swap, buyer: null } },
  {
    ...transaction(12, 500),
    eventData: {
      ...repay,
      collateralChange: -0.2,
      collateralChangeUsd: -500,
      leverage: { ...zapEvent, eventType: 'Repay', stateCollateralUsed: 0.2, borrowedFromStateCollateral: 500 },
    },
  },
  { ...transaction(15, 500), eventData: repay },
  { ...transaction(20, 500), eventData: { ...repay, isInSoftLiquidation: true } },
  { ...transaction(25, 500), eventData: liquidationRepay },
  { ...transaction(30, 500), eventData: { ...liquidationRepay, type: 'Liquidate' } },
  {
    ...transaction(35, 500),
    eventData: { ...liquidationRepay, liquidation: { ...liquidationRepay.liquidation, liquidator: MOCK_USER } },
  },
]

const MarketActivityStory = ({ mint = false }: { mint?: boolean }) => {
  const tokens = { collateralToken, borrowToken, vaultToken: mint ? undefined : vaultToken }
  const activity = mint ? events.filter(event => event.eventData.kind !== 'vault_event') : events
  const isMobile = useIsMobile()

  return (
    <ActivityStoryTable
      query={constQ(activity.map(event => toActivityRow(event, tokens)))}
      meta={{ chainId: Chain.Ethereum, blockchainId: 'ethereum', addressDisplay: evmAddressDisplay }}
      hasValue={!isMobile}
      emptyTitle="No market activity found."
      errorTitle="Could not load market activity."
    />
  )
}

const meta: Meta = {
  title: 'Llamalend/Features/MarketActivity',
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

/** Swaps, collateral changes and vault events in the WETH/crvUSD lending market. */
export const LendMarketActivity: StoryObj<typeof meta> = { render: () => <MarketActivityStory /> }

/** Swaps and collateral changes in the WETH mint market. */
export const MintMarketActivity: StoryObj<typeof meta> = { render: () => <MarketActivityStory mint /> }
