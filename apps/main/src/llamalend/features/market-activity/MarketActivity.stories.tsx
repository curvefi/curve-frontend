import { getAddress } from 'viem'
import { fromDate } from '@curvefi/prices-api/timestamp'
import { evmAddressDisplay } from '@evm-ui/utils'
import { scanTxPath } from '@legacy-ui/utils'
import Stack from '@mui/material/Stack'
import type { Address, Token } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import { range } from '@primitives/objects.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { constQ } from '@ui/features/queries/util'
import { ActivityStoryProviders, ActivityStoryTable } from '@ui/features/tables/activity-table/ActivityTable.stories'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { toActivityRow as toBorrowActivityRow } from './hooks/useMarketActivityBorrowEventsTable'
import { type MarketSwapRow, toActivityRow as toSwapActivityRow } from './hooks/useMarketActivitySwapsTable'

const { Spacing } = SizesAndSpaces

const generateAddress = (seed: number): Address => `0x${seed.toString(16).padStart(40, '0')}`
const generateTxHash = (seed: number): Address => `0x${seed.toString(16).padStart(64, '0')}`

// Lending Mock Tokens (WETH/crvUSD market)
const COLLATERAL_TOKEN: Token = { symbol: 'WETH', address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' }

const BORROW_TOKEN: Token = { symbol: 'crvUSD', address: '0xf939E0A03FB07F59A73314E73794Be0E57ac1b4E' }

// Llamma Trades Mock Data Generator
const generateLlammaTrades = (count: number, collateralToken: Token, borrowToken: Token): MarketSwapRow[] => {
  const now = Date.now()

  return range(count).map(i => {
    const isBuy = i % 2 === 0
    const amountSold = Math.random() * 5 + 0.1
    const amountBought = Math.random() * 10000 + 500

    return {
      idSold: isBuy ? 1 : 0,
      idBought: isBuy ? 0 : 1,
      tokenSold: isBuy ? borrowToken : collateralToken,
      tokenBought: isBuy ? collateralToken : borrowToken,
      amountSold: isBuy ? amountBought : amountSold,
      amountBought: isBuy ? amountSold : amountBought,
      price: amountBought / amountSold,
      buyer: generateAddress(5000 + i),
      feeX: Math.random() * 0.001,
      feeY: Math.random() * 10,
      blockNumber: 19000000 + i * 75,
      timestamp: fromDate(new Date(now - i * 1800000)), // 30 minutes apart
      txHash: generateTxHash(5000 + i),
      blockchainId: 'ethereum',
      chainId: Chain.Ethereum,
    }
  })
}

const MOCK_USER = generateAddress(6000)
const borrow = {
  type: 'Borrow',
  collateralChange: 1.5,
  collateralChangeUsd: 3750,
  loanChange: 2500,
  loanChangeUsd: 2500,
} as const
const repay = { type: 'Repay', loanChange: -500, loanChangeUsd: -500 } as const
const zap = {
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
  liquidation: {
    user: MOCK_USER,
    liquidator: generateAddress(6001),
    collateralReceived: 0.5,
    stablecoinReceived: 0,
    debt: 500,
  },
}

const collateralEvents = [
  borrow,
  { ...borrow, collateralChange: 0.2, collateralChangeUsd: null, loanChange: 0, loanChangeUsd: 0 },
  { type: 'RemoveCollateral', collateralChange: -0.3, collateralChangeUsd: -750, loanChange: null },
  { ...borrow, leverage: { ...zap, eventType: 'Deposit', userCollateral: 1, debt: 2500, leverageCollateral: 0.5 } },
  {
    ...repay,
    collateralChange: -0.2,
    collateralChangeUsd: -500,
    leverage: { ...zap, eventType: 'Repay', stateCollateralUsed: 0.2, borrowedFromStateCollateral: 500 },
  },
  repay,
  { ...repay, isInSoftLiquidation: true },
  liquidationRepay,
  { ...liquidationRepay, liquidation: { ...liquidationRepay.liquidation, liquidator: MOCK_USER } },
] as const

const swapsQuery = constQ(generateLlammaTrades(20, COLLATERAL_TOKEN, BORROW_TOKEN).map(toSwapActivityRow))
const STORY_TIMESTAMP = Date.now()
const eventsQuery = constQ(
  collateralEvents.map((event, index) =>
    toBorrowActivityRow({
      user: MOCK_USER,
      isClosed: false,
      isPositionClosed: false,
      timestamp: fromDate(new Date(STORY_TIMESTAMP - index * 1800000)),
      txHash: generateTxHash(6000 + index),
      blockchainId: 'ethereum',
      chainId: Chain.Ethereum,
      collateralToken: COLLATERAL_TOKEN,
      borrowToken: BORROW_TOKEN,
      ...event,
    }),
  ),
)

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

/**
 * Lend Market Activity tables showing AMM swaps and collateral events.
 * Based on lending market: 0x4F79Fe450a2BAF833E8f50340BD230f5A3eCaFe9
 */
export const LendMarketActivity: StoryObj<typeof meta> = {
  render: () => (
    <Stack sx={{ gap: Spacing.md }}>
      <ActivityStoryTable
        query={swapsQuery}
        addressDisplay={{ ...evmAddressDisplay, formatAddress: getAddress, scanTxPath }}
        hasValue={false}
        emptyTitle="No AMM trades found."
        errorTitle="Could not load AMM trades."
      />
      <ActivityStoryTable
        query={eventsQuery}
        addressDisplay={{ ...evmAddressDisplay, formatAddress: getAddress, scanTxPath }}
        emptyTitle="No activity data found."
        errorTitle="Could not load activity data."
      />
    </Stack>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Activity tables for lending and crvUSD mint markets showing AMM swaps and collateral events. ' +
          'This example uses mock data based on a WETH/crvUSD lending market.',
      },
    },
  },
}
