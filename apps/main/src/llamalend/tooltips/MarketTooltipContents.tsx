import { AVAILABLE_LIQUIDITY_TITLE } from '@/llamalend/constants'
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

const SUPPLY_TITLE: Record<MarketType, string> = {
  [MarketType.Lend]: t`Total supplied`,
  [MarketType.Mint]: t`Debt ceiling`,
}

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

export const MarketSupplyRows = ({
  market: {
    assets: { borrowed },
    liquidity,
    liquidityUsd,
    debtCeiling,
    type,
  },
  isBorrowedSubtracted = false,
}: {
  market: LlamaMarket
  isBorrowedSubtracted?: boolean
}) => (
  <>
    <TooltipItems secondary>
      {maybe(type === MarketType.Lend ? liquidity + (borrowed.balance ?? 0) : debtCeiling, total => (
        <TooltipItem title={SUPPLY_TITLE[type]}>{formatToken(total, borrowed.symbol)}</TooltipItem>
      ))}
      <TooltipItem title={t`Total borrowed`}>
        {formatToken(
          maybe(borrowed.balance, balance => (isBorrowedSubtracted ? 0 - balance : balance)),
          borrowed.symbol,
        )}
      </TooltipItem>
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

export const AvailableLiquidityDescription = ({ marketType = MarketType.Lend }: { marketType?: MarketType }) => (
  <TooltipDescription text={AVAILABLE_LIQUIDITY_DESCRIPTION[marketType]} />
)

export const CollateralBorrowTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Collateral token, then borrow token. Mint markets take no deposits: to earn from their interest, deposit crvUSD in scrvUSD.`}
    />
  </TooltipWrapper>
)

export const MaxLtvDescription = () => (
  <TooltipDescription text={t`Most you can borrow against your collateral, at the fewest bands (4).`} />
)

export const TvlDescription = () => <TooltipDescription text={t`USD value of what the market holds.`} />

export const UtilizationDescription = () => (
  <TooltipDescription
    text={t`Share of supply that is borrowed. Higher utilization reduces available liquidity and, in lend markets, raises Borrow APR.`}
  />
)
