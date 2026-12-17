import { useLegacyUserHealthValue } from '@/llamalend/queries/user/user-health.query'
import { LEGACY_HEALTH_TOOLTIP } from '@/llamalend/tooltips/legacy/legacy-health.tooltip'
import type { UserMarketParams } from '@evm-ui/queries/query-types'
import { Stack, useTheme } from '@mui/material'
import { Metric } from '@ui/components/Metric'
import { Tooltip } from '@ui/components/Tooltip'
import { type QueryProp } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { decimal } from '@ui/lib/decimal'
import { getLegacyHealthValueColor } from '../market-position-details.utils'
import { LegacyHealthBar } from './LegacyHealthBar'

const { Spacing } = SizesAndSpaces

export const LegacyHealthDetails = ({
  params,
  softLiquidation: { data: softLiquidation },
}: {
  params: UserMarketParams
  softLiquidation: QueryProp<boolean>
}) => {
  const theme = useTheme()
  const healthQuery = useLegacyUserHealthValue(params)
  const health = healthQuery.data
  const { title, body } = LEGACY_HEALTH_TOOLTIP

  return (
    <Stack>
      <Stack sx={{ gap: Spacing.xs }}>
        <Stack direction="row" sx={{ alignItems: 'flex-end', gap: Spacing.md.mobile }}>
          <Metric
            category="llamalend.legacyPositionHealth"
            label={title}
            value={healthQuery}
            valueOptions={{ unit: 'none', color: getLegacyHealthValueColor({ health: decimal(health), theme }) }}
            valueTooltip={LEGACY_HEALTH_TOOLTIP}
          />
          <Tooltip title={title} body={body}>
            <Stack sx={{ flex: 1 }}>
              <LegacyHealthBar health={health && +health} softLiquidation={softLiquidation} />
            </Stack>
          </Tooltip>
        </Stack>
      </Stack>
    </Stack>
  )
}
