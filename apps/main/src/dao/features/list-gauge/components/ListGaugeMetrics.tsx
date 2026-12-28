import { formatNumber } from '@primitives/number.utils'
import { Metric } from '@ui/components/Metric'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { constQ, mapQuery } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { formatToken } from '@ui/lib/tokens'
import { SKIP_BRIBE_AMOUNT, SKIP_BRIBE_DURATION } from '../constants'
import { useVotiumEfficiency } from '../queries/votium-efficiency.query'

const ListGaugeMetric = ({ label, value, detail }: { label: string; value: string; detail?: string }) => (
  <Metric
    category="dao.crvStats"
    label={label}
    value={null}
    valueOptions={{ fallback: value, disableTooltip: true }}
    notional={detail ? constQ(detail) : undefined}
  />
)

// TODO: Show the split across incentive destinations here and in ListingOptions. For now, all incentives go to Votium.
const VotiumIncentives = () => (
  <ListGaugeMetric
    label={t`Incentives on`}
    value="Votium"
    detail={t`${formatToken(SKIP_BRIBE_AMOUNT / SKIP_BRIBE_DURATION, 'crvUSD', 'amount')} a week`}
  />
)

export const SkipPreviewMetrics = () => {
  const efficiency = useVotiumEfficiency({})
  return (
    <MetricsGrid variant="fill">
      <ListGaugeMetric label={t`Time saved`} value={t`7+ days`} />
      <Metric
        category="dao.crvStats"
        label={t`Incentive efficiency`}
        value={mapQuery(efficiency, rate => rate * 100)}
        valueOptions={{ unit: 'percentage', formatter: value => `≈${Math.round(+value)}`, disableTooltip: true }}
        notional={mapQuery(efficiency, rate => t`${formatNumber(rate, 'usd.amount')} of CRV per $1`)}
        labelTooltip={{
          title: t`This statistic is for bribers`,
          body: t`It tells you how much gauge emission rewards (CRV) liquidity providers will get for each dollar spent on pool bribes.
A value above $1 means that it's cheaper to bribe compared to directly handing out liquidity mining rewards.`,
        }}
      />
      <VotiumIncentives />
    </MetricsGrid>
  )
}

export const SkipSuccessMetrics = () => (
  <MetricsGrid variant="fill">
    <VotiumIncentives />
    <ListGaugeMetric
      label={t`First tranche`}
      value={t`Next Thursday`}
      detail={t`Then weekly, ${SKIP_BRIBE_DURATION} in total`}
    />
    <ListGaugeMetric
      label={t`Left to spend`}
      value={formatToken(SKIP_BRIBE_AMOUNT, 'crvUSD', 'amount')}
      detail={t`${SKIP_BRIBE_DURATION} of ${SKIP_BRIBE_DURATION} weeks`}
    />
  </MetricsGrid>
)

export const VoteSuccessMetrics = () => <ListGaugeMetric label={t`Vote ends`} value={t`In 7 days`} />
