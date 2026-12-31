import {
  BORROW_APR_DESCRIPTION,
  BORROW_RATE_TITLE,
  NET_BORROW_RATE_TITLE,
  TOTAL_SUPPLY_APY_TITLE,
  SUPPLY_RATE_TITLE,
  SCRVUSD_YIELD_TITLE,
} from '@/llamalend/constants'
import { crvUsdPages } from '@evm-ui/shared/routes'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import { InlineLink } from '@ui/components/InlineLink'
import {
  TooltipDescription,
  TooltipWrapper,
  TooltipFooter,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
} from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'
import { COMPOUNDING_CATEGORIES } from '@ui/lib/rates.utils'
import {
  type BorrowAprRowsProps,
  NetBorrowAprFormula,
  BorrowAprRows,
  NetBorrowAprDescription,
  type SupplyApyRowsProps,
  SupplyApyDescription,
  SupplyApyRows,
  BoostDescription,
  type CarryAprTooltipProps,
  CarryAprDescription,
} from './RatesTooltipContents'

export const borrowAprTooltip = (rows?: BorrowAprRowsProps) => ({
  title: BORROW_RATE_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={BORROW_APR_DESCRIPTION} />
      <NetBorrowAprFormula />
      {rows && <BorrowAprRows {...rows} />}
    </TooltipWrapper>
  ),
})

export const borrowAprCellTooltip = (rows: BorrowAprRowsProps, isNetRate = false) => ({
  title: isNetRate ? NET_BORROW_RATE_TITLE : BORROW_RATE_TITLE,
  body: (
    <TooltipWrapper>
      {isNetRate ? <NetBorrowAprDescription /> : <TooltipDescription text={BORROW_APR_DESCRIPTION} />}
      <BorrowAprRows {...rows} />
    </TooltipWrapper>
  ),
})

export const netBorrowAprTooltip = () => ({
  title: NET_BORROW_RATE_TITLE,
  body: (
    <TooltipWrapper>
      <NetBorrowAprDescription />
      <NetBorrowAprFormula />
    </TooltipWrapper>
  ),
})

export const netBorrowAprFormTooltip = () => ({
  title: t`Net borrow APR`,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Borrow APR minus collateral yield, as if your collateral were worth as much as your debt. Below 0%, the yield pays more than the interest. Carry APR uses your actual collateral and debt.`}
      />
      <NetBorrowAprFormula hasIncentives={false} />
      <TooltipFooter>{t`Excludes borrow incentives.`}</TooltipFooter>
    </TooltipWrapper>
  ),
})

export const supplyApyTooltip = (rows?: SupplyApyRowsProps) => ({
  title: SUPPLY_RATE_TITLE,
  body: (
    <TooltipWrapper>
      <SupplyApyDescription rows={rows} />
      <TooltipFormula formula={t`Total supply APY = Supply APY + token yield + incentives`} />
      {rows && <SupplyApyRows {...rows} />}
    </TooltipWrapper>
  ),
})

export const totalSupplyApyTooltip = () => ({
  title: TOTAL_SUPPLY_APY_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription
        text={t`Supply APY plus token yield and incentives, with CRV at 1× boost. Mint markets show the scrvUSD yield.`}
      />
      <TooltipFormula formula={t`Total supply APY = Supply APY + token yield + incentives`} />
      <TooltipFooter>{t`Incentives assume ${COMPOUNDING_CATEGORIES['llamalend.rewards'].adjective} compounding: you claim and redeposit them yourself.`}</TooltipFooter>
    </TooltipWrapper>
  ),
})

const BOOST_TITLE = t`Boost`

export const boostTooltip = () => ({
  title: BOOST_TITLE,
  body: (
    <TooltipWrapper>
      <BoostDescription />
      <TooltipFormula
        formula={t`Boost = min(0.4 × your stake + 0.6 × total stake × your veCRV share, your stake) ÷ (0.4 × your stake)`}
      />
    </TooltipWrapper>
  ),
})

export const boostCellTooltip = () => ({
  title: BOOST_TITLE,
  body: (
    <TooltipWrapper>
      <BoostDescription />
    </TooltipWrapper>
  ),
})

const CARRY_APR_TITLE = t`Carry APR`

export const carryAprTooltip = (props: CarryAprTooltipProps = {}) => ({
  title: CARRY_APR_TITLE,
  body: (
    <TooltipWrapper>
      <CarryAprDescription {...props} />
      <TooltipFormula
        formula={t`Carry APR = (C × y + X × yₓ − D × (B − I)) ÷ E`}
        terms={[
          { symbol: 'C', label: t`collateral tokens × oracle price` },
          { symbol: 'X', label: t`borrow tokens your collateral was converted into` },
          { symbol: 'E', label: t`equity` },
          { symbol: 'y, yₓ', label: t`yield APR of the collateral and of converted tokens` },
          { symbol: 'B', label: t`Borrow APR` },
          { symbol: 'I', label: t`borrow incentives APR, points excluded` },
        ]}
      />
    </TooltipWrapper>
  ),
})

export const carryAprCellTooltip = (props: CarryAprTooltipProps) => ({
  title: CARRY_APR_TITLE,
  body: (
    <TooltipWrapper>
      <CarryAprDescription {...props} />
    </TooltipWrapper>
  ),
})

export const MAX_CARRY_APR_TITLE = t`Max carry APR`

export type MaxCarryApr = {
  value: number | undefined
  leverage: number | null
  collateralApy: number | null
  borrowApy: number | null
}

type MaxCarryAprRowsProps = Partial<Pick<MaxCarryApr, 'leverage' | 'collateralApy' | 'borrowApy'>>

export const maxCarryAprTooltip = ({ leverage, collateralApy, borrowApy }: MaxCarryAprRowsProps = {}) => ({
  title: MAX_CARRY_APR_TITLE,
  body: (
    <TooltipWrapper>
      <TooltipDescription text={t`≈ Yearly return on your equity at max leverage and current rates.`} />
      <TooltipFormula formula={t`Max carry APR = L × y − (L − 1) × B`} />
      <TooltipItems secondary>
        <TooltipItem title={t`Max leverage (L)`}>{formatNumber(leverage, 'multiplier')}</TooltipItem>
        <TooltipItem title={t`Collateral yield APY (y)`}>{formatNumber(collateralApy, 'percent.rate')}</TooltipItem>
        <TooltipItem title={t`Borrow APY (B)`}>{formatNumber(borrowApy, 'percent.rate')}</TooltipItem>
      </TooltipItems>
    </TooltipWrapper>
  ),
})

export const scrvUsdYieldTooltip = () => ({
  title: SCRVUSD_YIELD_TITLE,
  body: (
    <>
      <Typography variant="bodySRegular">{t`Projected yearly yield of scrvUSD at its current payout rate.`}</Typography>
      <Typography variant="bodySRegular">
        {t`Mint markets take no deposits. Part of their interest goes to scrvUSD: deposit crvUSD in the `}
        <InlineLink to={crvUsdPages.crvUsdStaking({ blockchainId: 'ethereum' })}>{t`Savings Vault`}</InlineLink>
        {t` to earn it.`}
      </Typography>
      <Typography variant="bodySRegular">
        {t`The share grows with the vault's size, up to a cap. The rest goes to veCRV holders and the DAO.`}
      </Typography>
    </>
  ),
})
