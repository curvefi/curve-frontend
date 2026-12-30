import { type CollateralYields, getCollateralYieldBreakdown, sumCollateralYields } from '@/llamalend/collateral-yields'
import {
  BORROW_APR_DESCRIPTION,
  BORROW_RATE_TITLE,
  NEGATIVE_NET_BORROW_APR_NOTE,
  NET_BORROW_RATE_TITLE,
} from '@/llamalend/constants'
import { getNetBorrowAprColor, hasEstimatedNetBorrowApr, isIncentivizedBorrow } from '@/llamalend/llama.utils'
import { getTotalAverageLabel } from '@/llamalend/rates.utils'
import type { ExtraIncentive } from '@evm-ui/types/market'
import { MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import { type Nullish, maybe } from '@primitives/objects.utils'
import {
  TooltipDescription,
  TooltipFooter,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipWrapper,
} from '@ui/components/TooltipComponents'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import { t } from '@ui/lib/i18n'
import { formatCappedRatePercent } from '@ui/lib/rates.utils'
import { NetBorrowAprDescription } from './NetBorrowAprTooltip'
import { RewardsTooltipItems } from './RewardTooltipItems'

export type BorrowAprRowsProps = {
  borrowApr: number | Nullish
  averageApr: number | Nullish
  totalBorrowApr: number | Nullish
  totalAverageBorrowApr: number | Nullish
  periodLabel: string // e.g. "7D", "30D"
  extraRewards: CampaignRewards[] | Nullish
  collateralYields: CollateralYields | Nullish
  collateralSymbol: string | Nullish
  isLoading?: boolean
}

/** The rates of the market: borrow APR, incentives, collateral yield and the net borrow APR */
export const BorrowAprRows = ({
  borrowApr,
  totalBorrowApr,
  totalAverageBorrowApr,
  averageApr,
  periodLabel,
  extraRewards,
  collateralYields,
  collateralSymbol,
  isLoading,
}: BorrowAprRowsProps) => {
  const hasNetRate = hasEstimatedNetBorrowApr({ extraRewards, collateralYields })
  const collateralYieldApr = maybe(collateralYields, yields => sumCollateralYields(yields, 'collateral'))
  const collateralRewards: ExtraIncentive[] =
    maybe(collateralYields, yields =>
      getCollateralYieldBreakdown(yields, 'crv', collateralSymbol).map(({ label, apr }) => ({
        title: label,
        percentage: -apr,
        address: MAINNET_CRV_ADDRESS,
        blockchainId: 'ethereum',
      })),
    ) ?? []
  return (
    <>
      <Stack>
        <TooltipItems secondary>
          <TooltipItem title={BORROW_RATE_TITLE}>{formatCappedRatePercent(borrowApr)}</TooltipItem>
          <TooltipItem variant="subItem" loading={isLoading} title={t`${periodLabel} average`}>
            {formatCappedRatePercent(averageApr)}
          </TooltipItem>
        </TooltipItems>

        {!!extraRewards?.length && (
          <TooltipItems secondary>
            <RewardsTooltipItems title={t`Incentives`} tooltipType="borrow" extraRewards={extraRewards} />
          </TooltipItems>
        )}

        {collateralYieldApr != null && (
          <TooltipItems secondary>
            <TooltipItem title={t`Collateral yield`}>{formatCappedRatePercent(-collateralYieldApr)}</TooltipItem>
            {maybe(collateralYields, yields =>
              getCollateralYieldBreakdown(yields, 'collateral', collateralSymbol).map(({ label, apr }) => (
                <TooltipItem key={label} variant="subItem" title={label}>
                  {formatCappedRatePercent(-apr)}
                </TooltipItem>
              )),
            )}
          </TooltipItems>
        )}

        {collateralRewards.length > 0 && (
          <TooltipItems secondary>
            <RewardsTooltipItems
              title={t`Collateral rewards`}
              tooltipType="borrow"
              extraIncentives={collateralRewards}
            />
          </TooltipItems>
        )}

        {totalBorrowApr != null && hasNetRate && (
          <TooltipItems>
            <TooltipItem variant="primary" title={t`Net borrow APR`} valueColor={getNetBorrowAprColor(totalBorrowApr)}>
              {formatCappedRatePercent(totalBorrowApr)}
            </TooltipItem>
            <TooltipItem variant="subItem" loading={isLoading} title={getTotalAverageLabel(periodLabel, extraRewards)}>
              {formatCappedRatePercent(totalAverageBorrowApr)}
            </TooltipItem>
          </TooltipItems>
        )}
      </Stack>
      {hasNetRate && isIncentivizedBorrow(totalBorrowApr) && (
        <TooltipFooter>{NEGATIVE_NET_BORROW_APR_NOTE}</TooltipFooter>
      )}
    </>
  )
}

export const BorrowAprDefinition = () => (
  <>
    <TooltipDescription text={BORROW_APR_DESCRIPTION} />
    <TooltipFormula formula={t`Net borrow APR = Borrow APR − collateral yield and rewards − incentives`} />
  </>
)

/** The definition, then the market rates when they are given */
export const BorrowAprTooltipContent = ({ rows }: { rows?: BorrowAprRowsProps }) => (
  <TooltipWrapper>
    <BorrowAprDefinition />
    {rows && <BorrowAprRows {...rows} />}
  </TooltipWrapper>
)

export const borrowAprTooltip = (rows?: BorrowAprRowsProps) => ({
  title: BORROW_RATE_TITLE,
  body: <BorrowAprTooltipContent rows={rows} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const borrowAprCellTooltip = (rows: BorrowAprRowsProps, isNetRate = false) => ({
  title: isNetRate ? NET_BORROW_RATE_TITLE : BORROW_RATE_TITLE,
  body: (
    <TooltipWrapper>
      {isNetRate ? <NetBorrowAprDescription /> : <TooltipDescription text={BORROW_APR_DESCRIPTION} />}
      <BorrowAprRows {...rows} />
    </TooltipWrapper>
  ),
})
