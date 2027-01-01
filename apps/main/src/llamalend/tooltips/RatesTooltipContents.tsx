import { type CollateralYields, getCollateralYieldBreakdown, sumCollateralYields } from '@/llamalend/collateral-yields'
import {
  BORROW_RATE_TITLE,
  NEGATIVE_NET_BORROW_APR_NOTE,
  TOTAL_SUPPLY_APY_TITLE,
  SUPPLY_RATE_TITLE,
} from '@/llamalend/constants'
import {
  getNetBorrowAprColor,
  hasEstimatedNetBorrowApr,
  isIncentivizedBorrow,
  hasNetSupplyRate,
} from '@/llamalend/llama.utils'
import { getTotalAverageLabel } from '@/llamalend/rates.utils'
import { daoPages } from '@evm-ui/shared/routes'
import type { ExtraIncentive } from '@evm-ui/types/market'
import { MAINNET_CRV_ADDRESS, MAINNET_CRV } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatNumber } from '@primitives/number.utils'
import { maybe, type Nullish, notFalsy } from '@primitives/objects.utils'
import { InlineLink } from '@ui/components/InlineLink'
import { RewardIcon } from '@ui/components/RewardIcon'
import {
  TooltipDescription,
  TooltipFormula,
  TooltipItem,
  TooltipItems,
  TooltipFooter,
  TooltipWrapper,
  TooltipValueLink,
} from '@ui/components/TooltipComponents'
import type { RewardsAction } from '@ui/features/campaigns/external-campaign.types'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { MerklIcon } from '@ui/icons/MerklIcon'
import { t } from '@ui/lib/i18n'
import { formatCappedRatePercent, aprToApy, COMPOUNDING_CATEGORIES } from '@ui/lib/rates.utils'

const { Spacing, IconSize } = SizesAndSpaces

export const BoostDescription = () => (
  <Typography variant="bodySRegular">
    {t`Multiplier on your CRV rewards from your veCRV, 1× to 2.5×. To raise it, `}
    <InlineLink to={daoPages.veCrv()}>{t`lock CRV`}</InlineLink>
    {t` for veCRV, or deposit through a boost provider (Convex, Stake DAO, Yearn).`}
  </Typography>
)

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

export type CarryAprTooltipProps = { hasYieldMultiple?: boolean }

export const CarryAprDescription = ({ hasYieldMultiple }: CarryAprTooltipProps) => (
  <>
    <TooltipDescription
      text={t`≈ Yearly return on your equity at current rates: yield and incentives, minus interest.`}
    />
    {hasYieldMultiple && (
      <TooltipDescription
        text={t`The figure below is Carry APR ÷ collateral yield: how many times the collateral yield you earn.`}
      />
    )}
  </>
)

export const NetBorrowAprDescription = () => (
  <TooltipDescription
    text={t`Borrow APR minus collateral yield and incentives, as if your collateral were worth as much as your debt. Below 0%, they pay more than the interest. Carry APR uses your actual collateral and debt.`}
  />
)

export const NetBorrowAprFormula = ({ hasIncentives = true }: { hasIncentives?: boolean }) => (
  <TooltipFormula
    formula={hasIncentives ? t`Net borrow APR = B − y − I` : t`Net borrow APR = B − y`}
    terms={notFalsy(
      { symbol: 'B', label: t`Borrow APR` },
      { symbol: 'y', label: t`collateral yield APR, plus pool fees and CRV if the collateral is a Curve LP token` },
      hasIncentives && { symbol: 'I', label: t`borrow incentives APR, points excluded` },
    )}
  />
)

type RewardsTooltipItemsProps = {
  title: string
  boostedApr?: number | Nullish
  extraRewards?: CampaignRewards[]
  tooltipType: Extract<RewardsAction, 'borrow' | 'supply'>
  extraIncentives?: ExtraIncentive[]
}

const RewardsTooltipItems = ({
  title,
  extraRewards = [],
  extraIncentives = [],
  tooltipType,
}: RewardsTooltipItemsProps) => {
  const totalExtraPercentage =
    extraIncentives.length > 0
      ? formatNumber(
          extraIncentives.reduce((sum, item) => sum + (item.percentage || 0), 0),
          'percent.rate',
        )
      : undefined

  return (
    <>
      <TooltipItem title={title}>{totalExtraPercentage}</TooltipItem>
      {extraIncentives.map(({ percentage, title, address, blockchainId }, i) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- Existing violation before enabling this rule.
        <TooltipItem key={i} variant="subItem" title={title} titleIcon={{ blockchainId, address, size: 'sm' }}>
          {formatNumber(percentage, 'percent.rate')}
        </TooltipItem>
      ))}
      {extraRewards.map(
        (r, i) =>
          r.action === tooltipType && (
            <TooltipItem
              variant="subItem"
              // eslint-disable-next-line @eslint-react/no-array-index-key -- Existing violation before enabling this rule.
              key={i}
              title={r.reward?.type === 'apr' ? r.symbol || '' : t`Points`}
              titleAdornment={<RewardIcon size="md" src={r.platformImageId} alt={r.platform} />}
            >
              <TooltipValueLink href={r.dashboardLink}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs }}>
                  {r.isMerkl && <MerklIcon sx={{ fontSize: IconSize.sm }} />}
                  {r.reward?.type === 'apr'
                    ? `${tooltipType === 'supply' ? '+' : ''}${formatNumber(tooltipType === 'supply' ? aprToApy(r.reward.value, 'llamalend.rewards') : -r.reward.value, 'percent.rate')}`
                    : formatNumber(r.reward?.value, 'multiplier')}
                </Stack>
              </TooltipValueLink>
            </TooltipItem>
          ),
      )}
    </>
  )
}

type SupplyBoostType = 'market' | 'user'

type SupplyBoost = {
  type: SupplyBoostType
  apy: number | Nullish
  totalApy: number | Nullish
  totalAverageApy?: number | Nullish
}

export type SupplyApyRowsProps = {
  supplyApy: number | Nullish
  averageSupplyApy: number | Nullish
  periodLabel: string
  extraRewards: CampaignRewards[]
  extraIncentives: ExtraIncentive[]
  totalApy: number | Nullish
  totalAverageApy?: number | Nullish
  boost: SupplyBoost
  rebasingYieldApy: number | Nullish
  rebasingSymbol?: string | Nullish
  isLoading: boolean
}

export const SupplyApyRows = ({
  supplyApy,
  averageSupplyApy,
  periodLabel,
  extraRewards,
  extraIncentives,
  totalApy,
  totalAverageApy,
  boost,
  rebasingYieldApy,
  rebasingSymbol,
  isLoading,
}: SupplyApyRowsProps) => {
  const hasIncentives = !!(extraRewards.length || extraIncentives.length)
  const hasRebasingYield = rebasingYieldApy != null
  const showBoostRow = boost.type === 'market' && !!boost.apy

  return (
    <>
      <Stack>
        <TooltipItems secondary>
          <TooltipItem title={SUPPLY_RATE_TITLE} loading={isLoading}>
            {formatCappedRatePercent(supplyApy)}
          </TooltipItem>
          <TooltipItem variant="subItem" loading={isLoading} title={t`${periodLabel} average`}>
            {formatCappedRatePercent(averageSupplyApy)}
          </TooltipItem>
        </TooltipItems>

        {hasIncentives && (
          <TooltipItems secondary>
            <RewardsTooltipItems
              title={t`Incentives`}
              tooltipType="supply"
              extraRewards={extraRewards}
              extraIncentives={extraIncentives}
            />
          </TooltipItems>
        )}

        {hasRebasingYield && (
          <TooltipItems secondary>
            <TooltipItem title={t`Token yield`} loading={isLoading}>
              {formatCappedRatePercent(rebasingYieldApy)}
            </TooltipItem>
            {!!rebasingSymbol && (
              <TooltipItem variant="subItem" title={rebasingSymbol}>
                {formatCappedRatePercent(rebasingYieldApy)}
              </TooltipItem>
            )}
          </TooltipItems>
        )}

        {totalApy != null && hasNetSupplyRate({ extraRewards, extraIncentives, rebasingYieldApy }) && (
          <TooltipItems borderTop>
            <TooltipItem variant="primary" title={TOTAL_SUPPLY_APY_TITLE} loading={isLoading}>
              {formatCappedRatePercent(totalApy)}
            </TooltipItem>
            {/* Historical boost data is only available at the market level, so user totals do not show an average. */}
            {boost.type === 'market' && (
              <TooltipItem
                variant="subItem"
                loading={isLoading}
                title={getTotalAverageLabel(periodLabel, extraRewards)}
              >
                {formatCappedRatePercent(totalAverageApy)}
              </TooltipItem>
            )}
          </TooltipItems>
        )}

        {showBoostRow && (
          <TooltipItems secondary extraMargin>
            <TooltipItem
              title={t`CRV at max boost (2.5×)`}
              titleIcon={{ blockchainId: MAINNET_CRV.blockchainId, address: MAINNET_CRV.address, size: 'sm' }}
              loading={isLoading}
              variant="independent"
            >
              {formatCappedRatePercent(boost.apy)}
            </TooltipItem>
          </TooltipItems>
        )}

        {showBoostRow && (
          <TooltipItems borderTop>
            <TooltipItem variant="primary" title={t`Total at max boost`} loading={isLoading}>
              {formatCappedRatePercent(boost.totalApy)}
            </TooltipItem>
            <TooltipItem variant="subItem" loading={isLoading} title={getTotalAverageLabel(periodLabel, extraRewards)}>
              {boost.totalAverageApy == null ? 'N/A' : formatCappedRatePercent(boost.totalAverageApy)}
            </TooltipItem>
          </TooltipItems>
        )}
      </Stack>

      {(hasIncentives || showBoostRow) && <TooltipFooter>{INCENTIVES_COMPOUNDING_NOTE}</TooltipFooter>}
    </>
  )
}

const INCENTIVES_COMPOUNDING_NOTE = t`Incentives assume ${COMPOUNDING_CATEGORIES['llamalend.rewards'].adjective} compounding.`

const TOTAL_DESCRIPTION: Record<SupplyBoostType, string> = {
  market: t`The total adds token yield and incentives, with CRV at 1× boost.`,
  user: t`The total adds token yield and incentives at your boost, as if your whole deposit were staked.`,
}

const hasTotalRow = ({ totalApy, ...extras }: SupplyApyRowsProps) => totalApy != null && hasNetSupplyRate(extras)

export const SupplyApyDescription = ({ rows }: { rows?: SupplyApyRowsProps }) => (
  <TooltipDescription
    text={notFalsy(
      t`Interest lenders earn from borrowers, compounded.`,
      (!rows || hasTotalRow(rows)) && TOTAL_DESCRIPTION[rows?.boost.type ?? 'market'],
      !rows && t`Mint markets show the scrvUSD yield.`,
    ).join(' ')}
  />
)

export const SupplyApyCellTooltipContent = (rows: SupplyApyRowsProps) => (
  <TooltipWrapper>
    <SupplyApyDescription rows={rows} />
    <SupplyApyRows {...rows} />
  </TooltipWrapper>
)

export const SupplyIncentivesTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`CRV at your boost, plus token incentives and campaigns, as if your whole deposit were staked.`}
    />
  </TooltipWrapper>
)
