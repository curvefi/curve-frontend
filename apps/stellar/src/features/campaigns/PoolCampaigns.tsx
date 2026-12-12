import type { ReactNode } from 'react'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import type { CampaignRewards } from '@ui/features/campaigns/types'
import { getPointsCampaignRows } from '@ui/features/points-campaigns/points-campaigns.utils'
import { PointsCampaignsTable } from '@ui/features/points-campaigns/PointsCampaignsTable'
import type { YieldBreakdownData } from '@ui/features/pools/yield-breakdown/yield-breakdown.utils'
import { YieldBreakdown } from '@ui/features/pools/yield-breakdown/YieldBreakdown'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

export const PoolCampaigns = ({
  campaigns,
  yieldBreakdown,
  totalTooltip,
}: {
  campaigns: QueryProp<CampaignRewards[]>
  yieldBreakdown: QueryProp<YieldBreakdownData>
  totalTooltip: ReactNode
}) => {
  const points = mapQuery(campaigns, getPointsCampaignRows)

  return (
    <>
      <YieldBreakdown
        rows={mapQuery(yieldBreakdown, data => data.rows)}
        total={mapQuery(yieldBreakdown, data => data.total)}
        maxBoostTotal={mapQuery(yieldBreakdown, data => data.maxBoostTotal)}
        totalTooltip={totalTooltip}
      />
      {!!points.data?.length && (
        <Card size="small">
          <CardHeader title={t`Points Campaigns`} />
          <PointsCampaignsTable rows={points.data} />
        </Card>
      )}
    </>
  )
}
