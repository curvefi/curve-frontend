import { SUPPLY_RATE_TITLE } from '@/llamalend/constants'
import { hasNetSupplyRate } from '@/llamalend/llama.utils'
import { getTotalAverageLabel } from '@/llamalend/rates.utils'
import type { ExtraIncentive } from '@evm-ui/types/market'
import { MAINNET_CRV } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import { notFalsy, type Nullish } from '@primitives/objects.utils'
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
import { COMPOUNDING_CATEGORIES, formatCappedRatePercent } from '@ui/lib/rates.utils'
import { RewardsTooltipItems } from './RewardTooltipItems'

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

/** The supply rates of the market or of the user: supply APY, incentives, token yield, totals and max boost */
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

/** The user's total counts the incentives on the whole deposit, whatever part of it is staked */
const TOTAL_DESCRIPTION: Record<SupplyBoostType, string> = {
  market: t`The total adds token yield and incentives, with CRV at 1× boost.`,
  user: t`The total adds token yield and incentives at your boost, as if your whole deposit were staked.`,
}

const hasTotalRow = ({ totalApy, ...extras }: SupplyApyRowsProps) => totalApy != null && hasNetSupplyRate(extras)

/** Without rows it explains a column header, which covers the mint markets too */
const SupplyApyDescription = ({ rows }: { rows?: SupplyApyRowsProps }) => (
  <TooltipDescription
    text={notFalsy(
      t`Interest lenders earn from borrowers, compounded.`,
      (!rows || hasTotalRow(rows)) && TOTAL_DESCRIPTION[rows?.boost.type ?? 'market'],
      !rows && t`Mint markets show the scrvUSD yield.`,
    ).join(' ')}
  />
)

const SupplyApyDefinition = ({ rows }: { rows?: SupplyApyRowsProps }) => (
  <>
    <SupplyApyDescription rows={rows} />
    <TooltipFormula formula={t`Total supply APY = Supply APY + token yield + incentives`} />
    <TooltipFormula
      formula={t`Supply APY = U × (e^(B × (1 − F)) − 1)`}
      terms={[
        { symbol: 'U', label: t`utilization` },
        { symbol: 'B', label: t`Borrow APR` },
        { symbol: 'F', label: t`admin fee on the interest, 0% on v1 markets` },
      ]}
    />
  </>
)

/** The definition, then the supply rates when they are given */
export const SupplyApyTooltipContent = ({ rows }: { rows?: SupplyApyRowsProps }) => (
  <TooltipWrapper>
    <SupplyApyDefinition rows={rows} />
    {rows && <SupplyApyRows {...rows} />}
  </TooltipWrapper>
)

export const supplyApyTooltip = (rows?: SupplyApyRowsProps) => ({
  title: SUPPLY_RATE_TITLE,
  body: <SupplyApyTooltipContent rows={rows} />,
})

/** A table cell explains itself with its own values: the formula stays in the column header */
export const SupplyApyCellTooltipContent = (rows: SupplyApyRowsProps) => (
  <TooltipWrapper>
    <SupplyApyDescription rows={rows} />
    <SupplyApyRows {...rows} />
  </TooltipWrapper>
)

export const TOTAL_SUPPLY_APY_TITLE = t`Total supply APY`

export const TotalSupplyApyTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription
      text={t`Supply APY plus token yield and incentives, with CRV at 1× boost. Mint markets show the scrvUSD yield.`}
    />
    <TooltipFormula formula={t`Total supply APY = Supply APY + token yield + incentives`} />
    <TooltipFooter>{t`Incentives assume ${COMPOUNDING_CATEGORIES['llamalend.rewards'].adjective} compounding: you claim and redeposit them yourself.`}</TooltipFooter>
  </TooltipWrapper>
)

export const totalSupplyApyTooltip = () => ({ title: TOTAL_SUPPLY_APY_TITLE, body: <TotalSupplyApyTooltipContent /> })
