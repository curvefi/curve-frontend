import { MarketType, MarketVersion } from '@evm-ui/types/market'

/** How a market opens leverage: the mint V0 zap, ZapV2, or ZapV2 with controller approval. */
export type LeverageType = 'v0' | 'zapV2' | 'zapV2Delegated' | null

type LoanKindSpec = { marketType: MarketType; version: MarketVersion; leverageType: LeverageType }

/**
 * What a market's contracts support. Mint markets are all v1 today, but share the shape so mint v2 can be added.
 * Whether a test uses leverage is a test-case option, so "no leverage" is not a kind.
 */
export const LOAN_KINDS = {
  MintLegacy: { marketType: MarketType.Mint, version: MarketVersion.v1, leverageType: 'v0' }, // ZAP_V0_MINT_MARKETS
  MintZap: { marketType: MarketType.Mint, version: MarketVersion.v1, leverageType: 'zapV2Delegated' }, // factory mint
  LendNoZap: { marketType: MarketType.Lend, version: MarketVersion.v1, leverageType: null }, // Ethereum ids < 9
  LendZap: { marketType: MarketType.Lend, version: MarketVersion.v1, leverageType: 'zapV2' }, // Ethereum ids 9–27
  LendZapDelegated: { marketType: MarketType.Lend, version: MarketVersion.v1, leverageType: 'zapV2Delegated' }, // ids ≥ 28
  LendV2: { marketType: MarketType.Lend, version: MarketVersion.v2, leverageType: 'zapV2Delegated' },
} as const satisfies Record<string, LoanKindSpec>

export type LoanKind = keyof typeof LOAN_KINDS

/** Borrow more never uses the V0 zap, so only ZapV2 markets borrow more with leverage. */
export const hasLeveragedBorrowMore = ({ leverageType }: LoanKindSpec) =>
  leverageType === 'zapV2' || leverageType === 'zapV2Delegated'
