import { SUPPLY_RATE_TITLE } from '@/llamalend/constants'
import { hasNetSupplyRate } from '@/llamalend/llama.utils'
import type { ExtraIncentive } from '@evm-ui/types/market'
import { MAINNET_CRV } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import type { Nullish } from '@primitives/objects.utils'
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
              <TooltipItem variant="subItem" loading={isLoading} title={t`${periodLabel} average`}>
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
            <TooltipItem variant="subItem" loading={isLoading} title={t`${periodLabel} average`}>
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

const SupplyApyDescription = () => (
  <TooltipDescription
    text={t`Interest lenders earn from borrowers, compounded. The figure below adds token yield and incentives, compounded ${COMPOUNDING_CATEGORIES['llamalend.rewards'].adjective}. Mint markets show the scrvUSD yield.`}
  />
)

export const SupplyApyDefinition = () => (
  <>
    <SupplyApyDescription />
    <TooltipFormula formula={t`Total supply APY = Supply APY + token yield + incentives`} />
    <TooltipFormula
      formula={t`Supply APR = B × U × (1 − admin fee)`}
      terms={[
        { symbol: 'B', label: t`Borrow APR` },
        { symbol: 'U', label: t`utilization` },
      ]}
    />
    <TooltipDescription text={t`Supply APY is this rate compounded.`} />
  </>
)

/** The definition, then the supply rates when they are given */
export const SupplyApyTooltipContent = ({ rows }: { rows?: SupplyApyRowsProps }) => (
  <TooltipWrapper>
    <SupplyApyDefinition />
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
    <SupplyApyDescription />
    <SupplyApyRows {...rows} />
  </TooltipWrapper>
)

export const TOTAL_SUPPLY_APY_TITLE = t`Total supply APY`

export const TotalSupplyApyTooltipContent = () => (
  <TooltipWrapper>
    <TooltipDescription text={t`Supply APY plus token yield and incentives.`} />
    <TooltipFormula formula={t`Total supply APY = Supply APY + token yield + incentives`} />
    <TooltipFooter>{t`Incentives assume ${COMPOUNDING_CATEGORIES['llamalend.rewards'].adjective} compounding: you claim and redeposit them yourself.`}</TooltipFooter>
  </TooltipWrapper>
)

export const totalSupplyApyTooltip = () => ({ title: TOTAL_SUPPLY_APY_TITLE, body: <TotalSupplyApyTooltipContent /> })
