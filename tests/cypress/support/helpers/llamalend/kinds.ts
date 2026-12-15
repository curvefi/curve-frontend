import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { oneBool, oneOf } from '@cy/support/generators'
import { getTestIteration } from '@cy/support/seed'
import { MarketType, MarketVersion } from '@evm-ui/types/market'
import { assert, notFalsy, objectKeys } from '@primitives/objects.utils'
import type { TestMarket } from './markets.constants'

type LeverageSpec = {
  borrowMore: boolean
  /** Whether the swap takes a route from the router API. Otherwise the zap contract has its own built-in routes */
  routed: boolean
  repayFromCollateral: 'deleverage' | 'zapV2'
  calldataLimit: boolean
  controllerApproval: boolean
}

/** What each way of opening leverage supports. */
const LEVERAGE_TYPES = {
  // llamalend.js V0 leverage only creates loans, so borrow more is unleveraged on these markets
  v0: {
    borrowMore: false,
    routed: false,
    repayFromCollateral: 'deleverage',
    calldataLimit: false,
    controllerApproval: false,
  },
  zapV2: {
    borrowMore: true,
    routed: true,
    repayFromCollateral: 'zapV2',
    calldataLimit: true,
    controllerApproval: false,
  },
  zapV2Delegated: {
    borrowMore: true,
    routed: true,
    repayFromCollateral: 'zapV2',
    calldataLimit: false,
    controllerApproval: true,
  },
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

/** Every kind, to build the test tables by filtering on what each kind supports */
export const LOAN_KIND_NAMES = objectKeys(LOAN_KINDS)

let runMarketType: MarketType | undefined

const MARKET_TYPES = Object.values(MarketType)

/** CI cycles through the market types across its iterations. Other runs draw one from the seed */
const getRunMarketType = () => {
  const iteration = getTestIteration()
  return (runMarketType ??=
    iteration === undefined ? oneOf(...MARKET_TYPES) : MARKET_TYPES[iteration % MARKET_TYPES.length])
}

/** The kinds a mocked test row runs on in this run: one random kind of the run's market type among `kinds`, if any */
export const pickLoanKinds = (kinds: readonly LoanKind[]): LoanKind[] => {
  const runLoanKinds = kinds.filter(kind => LOAN_KINDS[kind].marketType === getRunMarketType())
  return notFalsy(runLoanKinds.length && oneOf(...runLoanKinds))
}

const isLoanKind = (kind: string): kind is LoanKind => kind in LOAN_KINDS

/** The kinds a run on real markets covers: the comma separated TEST_LOAN_KINDS when set, else one seeded kind per market type */
export const getRunLoanKinds = (): LoanKind[] =>
  process.env.TEST_LOAN_KINDS
    ? process.env.TEST_LOAN_KINDS.split(',')
        .map(name => name.trim())
        .map(kind => assert(isLoanKind(kind) && kind, `Unknown kind ${kind}`))
    : MARKET_TYPES.map(marketType => oneOf(...LOAN_KIND_NAMES.filter(k => LOAN_KINDS[k].marketType === marketType)))

const RUN_LEVERAGE = { on: () => true, off: () => false, random: oneBool }
const isRunLeverage = (leverage: string): leverage is keyof typeof RUN_LEVERAGE => leverage in RUN_LEVERAGE
let runLeveraged: boolean | undefined

/** Whether a run on real markets opens leverage where the market allows it: TEST_LEVERAGE `on`, `off` or `random` (default, picked once from the seed) */
export const isRunLeveraged = () => {
  const leverage = process.env.TEST_LEVERAGE || 'random'
  return (runLeveraged ??=
    RUN_LEVERAGE[assert(isRunLeverage(leverage) && leverage, `Unknown TEST_LEVERAGE ${leverage}`)]())
}

/** How leverage is opened on the kind's contracts, null when they have none */
export const getLeverageType = (kind: LoanKind): LeverageType => LOAN_KINDS[kind].leverageType

const getLoanKindLeverage = (kind: LoanKind) => {
  const leverageType = getLeverageType(kind)
  return leverageType && LEVERAGE_TYPES[leverageType]
}

export const hasLeveragedBorrowMore = (kind: LoanKind) => !!getLoanKindLeverage(kind)?.borrowMore
/** How the kind repays from the position collateral, null when it can only repay from the wallet */
export const getRepayFromCollateral = (kind: LoanKind) => getLoanKindLeverage(kind)?.repayFromCollateral ?? null
export const hasCalldataLimit = (kind: LoanKind) => !!getLoanKindLeverage(kind)?.calldataLimit
export const needsControllerApproval = (kind: LoanKind) => !!getLoanKindLeverage(kind)?.controllerApproval

/** What the market's leverage supports, null when its contracts have none or it isn't on the leverage allowlist */
export const getMarketLeverage = ({ kind, chainId, controller }: TestMarket) => {
  const { leverageType } = LOAN_KINDS[kind]
  return leverageType && isLeverageAllowed(chainId, controller) ? LEVERAGE_TYPES[leverageType] : null
}
export const getMarketType = ({ kind }: Pick<TestMarket, 'kind'>) => LOAN_KINDS[kind].marketType
export const getMarketVersion = ({ kind }: Pick<TestMarket, 'kind'>) => LOAN_KINDS[kind].version
export const byMarketType = <R extends Record<MarketType, unknown>>(kind: LoanKind, values: R): R[MarketType] =>
  values[getMarketType({ kind })]
