import { AVAILABLE_LIQUIDITY_TITLE } from '@/llamalend/constants'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { MarketType } from '@evm-ui/types/market'
import { formatNumber } from '@primitives/number.utils'
import {
  TooltipWrapper,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipDescription,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import {
  AvailableLiquidityDescription,
  MarketTypeFormulas,
  MarketSupplyRows,
  UtilizationDescription,
  TvlDescription,
  MaxLtvDescription,
} from './MarketTooltipContents'

const AVAILABLE_LIQUIDITY_FORMULA: Record<MarketType, string> = {
  [MarketType.Lend]: t`Lend markets: total supplied − total borrowed`,
  [MarketType.Mint]: t`Mint markets: debt ceiling − total borrowed`,
}

export const availableLiquidityTooltip = (marketType?: MarketType) => ({
  title: AVAILABLE_LIQUIDITY_TITLE,
  body: (
    <TooltipWrapper>
      <AvailableLiquidityDescription marketType={marketType} />
      <MarketTypeFormulas formulas={AVAILABLE_LIQUIDITY_FORMULA} marketType={marketType} />
    </TooltipWrapper>
  ),
})

export const availableLiquidityCellTooltip = (market: LlamaMarket) => ({
  title: AVAILABLE_LIQUIDITY_TITLE,
  body: (
    <TooltipWrapper>
      <AvailableLiquidityDescription marketType={market.type} />
      <MarketSupplyRows market={market} isBorrowedSubtracted />
    </TooltipWrapper>
  ),
})

export const totalDebtTooltip = () => ({
  title: t`Total debt`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`Total amount borrowers owe in this market, interest included.`} />
    </TooltipWrapper>
  ),
})

export const totalSuppliedTooltip = () => ({
  title: t`Total supplied`,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Total amount lenders have deposited in this market, including the part currently borrowed.`}
      />
    </TooltipWrapper>
  ),
})

const UTILIZATION_TITLE = t`Utilization`

export const utilizationTooltip = () => ({
  title: UTILIZATION_TITLE,
  body: (
    <TooltipWrapper>
      <UtilizationDescription />
      <TooltipFormula formula={t`Utilization = total borrowed ÷ total supplied (mint: ÷ debt ceiling)`} />
    </TooltipWrapper>
  ),
})

export const utilizationCellTooltip = (market: LlamaMarket) => ({
  title: UTILIZATION_TITLE,
  body: (
    <TooltipWrapper>
      <UtilizationDescription />
      <MarketSupplyRows market={market} />
    </TooltipWrapper>
  ),
})

const TVL_TITLE = t`TVL`

const TVL_FORMULA: Record<MarketType, string> = {
  [MarketType.Lend]: t`Lend markets: total collateral + available liquidity`,
  [MarketType.Mint]: t`Mint markets: total collateral`,
}

const formatUsd = (value: number) => formatNumber(value, 'usd.notional')

export const tvlTooltip = () => ({
  title: TVL_TITLE,
  body: (
    <TooltipWrapper>
      <TvlDescription />
      <MarketTypeFormulas formulas={TVL_FORMULA} />
    </TooltipWrapper>
  ),
})

export const tvlCellTooltip = ({ totalCollateralUsd, liquidityUsd, tvl, type }: LlamaMarket) => ({
  title: TVL_TITLE,
  body: (
    <TooltipWrapper>
      <TvlDescription />
      <TooltipItems secondary>
        <TooltipItem title={t`Total collateral`}>{formatUsd(totalCollateralUsd)}</TooltipItem>
        {type === MarketType.Lend && (
          <TooltipItem title={t`Available liquidity`}>{formatUsd(liquidityUsd)}</TooltipItem>
        )}
      </TooltipItems>
      <TooltipItems>
        <TooltipItem variant="primary" title={TVL_TITLE}>
          {formatUsd(tvl)}
        </TooltipItem>
      </TooltipItems>
    </TooltipWrapper>
  ),
})

const SOLVENCY_TITLE = t`Market solvency`

const SOLVENCY_DESCRIPTION: Record<MarketType, string> = {
  [MarketType.Lend]: t`Share of lender deposits still backed after bad debt.`,
  [MarketType.Mint]: t`Mint markets take no lender deposits, so they show no solvency.`,
}

export const solvencyTooltip = ({ isHeader }: { isHeader: boolean }) => ({
  title: SOLVENCY_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={SOLVENCY_DESCRIPTION[MarketType.Lend]} />
      <TooltipFormula formula={t`Solvency = (total assets − bad debt) ÷ total assets`} />
      {isHeader && <TooltipDescription text={SOLVENCY_DESCRIPTION[MarketType.Mint]} />}
    </TooltipWrapper>
  ),
})

export const solvencyCellTooltip = (type: MarketType) => ({
  title: SOLVENCY_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={SOLVENCY_DESCRIPTION[type]} />
    </TooltipWrapper>
  ),
})

const MAX_LTV_TITLE = t`Max LTV`

export const maxLtvTooltip = () => ({
  title: MAX_LTV_TITLE,
  body: (
    <TooltipWrapper>
      <MaxLtvDescription />
      <TooltipFormula formula={t`Max LTV ≈ 1 − loan discount − bands ÷ (2 × band width factor)`} />
    </TooltipWrapper>
  ),
})

export const maxLtvCellTooltip = () => ({
  title: MAX_LTV_TITLE,
  body: (
    <TooltipWrapper>
      <MaxLtvDescription />
    </TooltipWrapper>
  ),
})

export const maxLeverageTooltip = () => ({
  title: t`Max leverage`,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Highest leverage a new position can open at, with 4 bands and a swap at the oracle price. Swap fees, price impact and low liquidity reduce it.`}
      />
    </TooltipWrapper>
  ),
})

export const MARKET_PARAMETER_DESCRIPTION = {
  ammFee: t`Fee on each conversion in soft liquidation.`,
  interestAdminFee: t`Share of interest that goes to the fee receiver instead of lenders.`,
  ammAdminFee: t`Share of the AMM swap fees that goes to the fee receiver.`,
  bandWidthFactor: t`Sets how wide each band is: each band spans about 1 ÷ band width factor of the price. At 100, each band is about 1% wide.`,
  loanDiscount: t`Haircut on collateral value when the liquidation range is set. A higher loan discount lowers Max LTV. Liquidations use the smaller liquidation discount instead, so a new loan starts with at least about the gap between the two as its liquidation buffer.`,
  liquidationDiscount: t`Haircut on collateral value in the liquidation buffer. It is the liquidator's margin.`,
  pricePerShare: t`Borrow token one vault share is worth. It grows as interest accrues.`,
  borrowCap: t`Most that can be borrowed from this market in total.`,
  monetaryPolicy: t`Contract that sets Borrow APR from utilization (lend) or the crvUSD price (mint).`,
  oraclePrice: t`Collateral price the market uses for health, LTV and equity. The market's oracle contract computes it, usually from moving-average prices of Curve pools, so it trails sudden market moves and resists manipulation.`,
}

export const oraclePriceTooltip = () => ({
  title: t`Oracle price`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={MARKET_PARAMETER_DESCRIPTION.oraclePrice} />
    </TooltipWrapper>
  ),
})

export const currentPriceTooltip = () => ({
  title: t`Current price`,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`Price in the market's AMM. Conversions trade here.`} />
    </TooltipWrapper>
  ),
})
