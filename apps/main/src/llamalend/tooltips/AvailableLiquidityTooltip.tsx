import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { MarketType } from '@evm-ui/types/market'
import { formatNumber } from '@primitives/number.utils'
import { maybe } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'

export const AVAILABLE_LIQUIDITY_TITLE = t`Available liquidity`

const AVAILABLE_LIQUIDITY_FORMULA: Record<MarketType, string> = {
  [MarketType.Lend]: t`Lend markets: total supplied − total borrowed`,
  [MarketType.Mint]: t`Mint markets: debt ceiling − total borrowed`,
}

/** Lend markets are capped by what lenders supplied, mint markets by the debt ceiling */
const SUPPLY_TITLE: Record<MarketType, string> = {
  [MarketType.Lend]: t`Total supplied`,
  [MarketType.Mint]: t`Debt ceiling`,
}

/** One formula per market type, or both when the type is unknown (a column header shows every market) */
export const MarketTypeFormulas = ({
  formulas,
  marketType,
}: {
  formulas: Record<MarketType, string>
  marketType?: MarketType
}) =>
  (marketType ? [marketType] : [MarketType.Lend, MarketType.Mint]).map(type => (
    <TooltipFormula key={type} formula={formulas[type]} />
  ))

/** Total supplied (or debt ceiling), total borrowed and available liquidity of a market */
export const MarketSupplyRows = ({
  market: {
    assets: { borrowed },
    liquidity,
    liquidityUsd,
    debtCeiling,
    type,
  },
}: {
  market: LlamaMarket
}) => (
  <>
    <TooltipItems secondary>
      {maybe(type === MarketType.Lend ? liquidity + (borrowed.balance ?? 0) : debtCeiling, total => (
        <TooltipItem title={SUPPLY_TITLE[type]}>{formatToken(total, borrowed.symbol)}</TooltipItem>
      ))}
      <TooltipItem title={t`Total borrowed`}>{formatToken(borrowed.balance, borrowed.symbol)}</TooltipItem>
    </TooltipItems>
    <TooltipItems>
      <TooltipItem variant="primary" title={AVAILABLE_LIQUIDITY_TITLE}>
        {formatToken(liquidity, borrowed.symbol)}
        {formatNumber(liquidityUsd, 'usd.notional')}
      </TooltipItem>
    </TooltipItems>
  </>
)

const AVAILABLE_LIQUIDITY_DESCRIPTION: Record<MarketType, string> = {
  [MarketType.Lend]: t`Borrow token you can withdraw or borrow now. A borrow cap can limit how much you can borrow.`,
  [MarketType.Mint]: t`crvUSD you can borrow now.`,
}

const AvailableLiquidityDescription = ({ marketType = MarketType.Lend }: { marketType?: MarketType }) => (
  <TooltipDescription text={AVAILABLE_LIQUIDITY_DESCRIPTION[marketType]} />
)

export const AvailableLiquidityTooltipContent = ({ marketType }: { marketType?: MarketType }) => (
  <TooltipWrapper>
    <AvailableLiquidityDescription marketType={marketType} />
    <MarketTypeFormulas formulas={AVAILABLE_LIQUIDITY_FORMULA} marketType={marketType} />
  </TooltipWrapper>
)

export const availableLiquidityTooltip = (marketType?: MarketType) => ({
  title: AVAILABLE_LIQUIDITY_TITLE,
  body: <AvailableLiquidityTooltipContent marketType={marketType} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const availableLiquidityCellTooltip = (market: LlamaMarket) => ({
  title: AVAILABLE_LIQUIDITY_TITLE,
  body: (
    <TooltipWrapper>
      <AvailableLiquidityDescription marketType={market.type} />
      <MarketSupplyRows market={market} />
    </TooltipWrapper>
  ),
})
