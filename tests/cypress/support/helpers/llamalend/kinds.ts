import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { MarketType, MarketVersion } from '@evm-ui/types/market'
import type { TestMarket } from './markets.constants'

type LeverageSpec = {
  borrowMore: boolean
  repayFromCollateral: 'deleverage' | 'zapV2'
  calldataLimit: boolean
  controllerApproval: boolean
}

/** What each way of opening leverage supports. */
const LEVERAGE_TYPES = {
  // llamalend.js V0 leverage only creates loans, so borrow more is unleveraged on these markets
  v0: { borrowMore: false, repayFromCollateral: 'deleverage', calldataLimit: false, controllerApproval: false },
  zapV2: { borrowMore: true, repayFromCollateral: 'zapV2', calldataLimit: true, controllerApproval: false },
  zapV2Delegated: { borrowMore: true, repayFromCollateral: 'zapV2', calldataLimit: false, controllerApproval: true },
} as const satisfies Record<string, LeverageSpec>

type LeverageType = keyof typeof LEVERAGE_TYPES | null

type LoanKindSpec = { marketType: MarketType; version: MarketVersion; leverageType: LeverageType }

/** What a market's contracts support. */
const LOAN_KINDS = {
  MintLegacy: { marketType: MarketType.Mint, version: MarketVersion.v1, leverageType: 'v0' }, // ZAP_V0_MINT_MARKETS
  MintZap: { marketType: MarketType.Mint, version: MarketVersion.v1, leverageType: 'zapV2Delegated' }, // factory mint
  LendNoZap: { marketType: MarketType.Lend, version: MarketVersion.v1, leverageType: null }, // Ethereum ids < 9
  LendZap: { marketType: MarketType.Lend, version: MarketVersion.v1, leverageType: 'zapV2' }, // Ethereum ids 9–27
  LendZapDelegated: { marketType: MarketType.Lend, version: MarketVersion.v1, leverageType: 'zapV2Delegated' }, // ids ≥ 28
  LendV2: { marketType: MarketType.Lend, version: MarketVersion.v2, leverageType: 'zapV2Delegated' },
} as const satisfies Record<string, LoanKindSpec>

export type LoanKind = keyof typeof LOAN_KINDS

/** What the market's leverage supports, null when its contracts have none or it isn't on the leverage allowlist */
export const getMarketLeverage = ({ kind, chainId, controller }: TestMarket) => {
  const { leverageType } = LOAN_KINDS[kind]
  return leverageType && isLeverageAllowed(chainId, controller) ? LEVERAGE_TYPES[leverageType] : null
}
export const getMarketType = ({ kind }: Pick<TestMarket, 'kind'>) => LOAN_KINDS[kind].marketType
export const getMarketVersion = ({ kind }: Pick<TestMarket, 'kind'>) => LOAN_KINDS[kind].version
