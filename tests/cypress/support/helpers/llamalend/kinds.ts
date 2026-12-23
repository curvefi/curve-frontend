import { isLeverageAllowed } from '@/llamalend/llama.utils'
import { oneBool, oneOf } from '@cy/support/generators'
import { getTestIteration } from '@cy/support/seed'
import { MarketType, MarketVersion } from '@evm-ui/types/market'
import { assert, notFalsy, objectKeys } from '@primitives/objects.utils'
import { LOAN_TEST_KINDS, type TestMarket } from './markets.constants'

type ZapSpec = {
  borrowMore: boolean
  /** Whether the swap takes a route from the router API. The ZapV0 has its routes built into the contract */
  routed: boolean
  repayFromCollateral: 'deleverage' | 'zapV2'
  calldataLimit: boolean
  controllerApproval: boolean
}

/** What each way of opening leverage supports. */
const ZAP_TYPES = {
  zapV0: {
    borrowMore: false, // llamalend.js ZapV0 leverage only creates loans, so borrow more is unleveraged on these markets
    routed: false, // built-in routes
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
} as const satisfies Record<string, ZapSpec>

type ZapType = keyof typeof ZAP_TYPES | null

type LoanKindSpec = { marketType: MarketType; version: MarketVersion; zapType: ZapType }

/** What a market's contracts support. */
const LOAN_KINDS = {
  MintLegacy: { marketType: MarketType.Mint, version: MarketVersion.v1, zapType: 'zapV0' }, // ZAP_V0_MINT_MARKETS
  MintZap: { marketType: MarketType.Mint, version: MarketVersion.v1, zapType: 'zapV2Delegated' }, // factory mint
  LendNoZap: { marketType: MarketType.Lend, version: MarketVersion.v1, zapType: null }, // Ethereum ids < 9
  LendZap: { marketType: MarketType.Lend, version: MarketVersion.v1, zapType: 'zapV2' }, // Ethereum ids 9–27
  LendZapDelegated: { marketType: MarketType.Lend, version: MarketVersion.v1, zapType: 'zapV2Delegated' }, // ids ≥ 28
  LendV2: { marketType: MarketType.Lend, version: MarketVersion.v2, zapType: 'zapV2Delegated' },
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

/** The kinds a run on real markets covers: if not set, one seeded kind per market type */
export const getRunLoanKinds = (): LoanKind[] =>
  process.env.TEST_LOAN_KINDS
    ? process.env.TEST_LOAN_KINDS.split(',').map(kind => assert(isLoanKind(kind) && kind, `Unknown kind ${kind}`))
    : MARKET_TYPES.map(marketType => oneOf(...LOAN_TEST_KINDS.filter(k => LOAN_KINDS[k].marketType === marketType)))

let runLeverageEnabled: boolean | undefined

/** Whether a run on real markets opens leverage where the market allows it: `on`, `off` or `random` */
export const isRunLeverageEnabled = () => {
  const leverage = process.env.TEST_LEVERAGE || 'random'
  return (runLeverageEnabled ??= assert(
    ({ on: () => true, off: () => false, random: oneBool } as Partial<Record<string, () => boolean>>)[leverage],
    `Unknown TEST_LEVERAGE ${leverage}`,
  )())
}

/** How leverage is opened on the kind's contracts, null when they have none */
export const getZapType = (kind: LoanKind): ZapType => LOAN_KINDS[kind].zapType

const getZapSpec = (kind: LoanKind) => {
  const zapType = getZapType(kind)
  return zapType && ZAP_TYPES[zapType]
}

export const isLeveragedBorrowMoreSupported = (kind: LoanKind) => !!getZapSpec(kind)?.borrowMore
/** How the kind repays from the position collateral, null when it can only repay from the wallet */
export const getRepayFromCollateralZap = (kind: LoanKind) => getZapSpec(kind)?.repayFromCollateral ?? null
export const hasCalldataLimit = (kind: LoanKind) => !!getZapSpec(kind)?.calldataLimit
export const needsControllerApproval = (kind: LoanKind) => !!getZapSpec(kind)?.controllerApproval

/** What the market's leverage supports, null when its contracts have none or it isn't on the leverage allowlist */
export const getAvailableLeverageSpec = ({ kind, chainId, controller }: TestMarket) => {
  const { zapType } = LOAN_KINDS[kind]
  return zapType && isLeverageAllowed(chainId, controller) ? ZAP_TYPES[zapType] : null
}
/** Whether the create loan form shows the leverage checkbox: the market supports and allows leverage, like the app */
export const isCreateLoanLeverageAvailable = (market: TestMarket) => !!getAvailableLeverageSpec(market)
/** Whether the borrow more form shows the leverage checkbox: leverage is available and its zap can borrow more */
export const isLeveragedBorrowMoreAvailable = (market: TestMarket) => !!getAvailableLeverageSpec(market)?.borrowMore
export const getMarketType = ({ kind }: Pick<TestMarket, 'kind'>) => LOAN_KINDS[kind].marketType
export const getMarketVersion = ({ kind }: Pick<TestMarket, 'kind'>) => LOAN_KINDS[kind].version
export const byMarketType = <R extends Record<MarketType, unknown>>(kind: LoanKind, values: R): R[MarketType] =>
  values[getMarketType({ kind })]
