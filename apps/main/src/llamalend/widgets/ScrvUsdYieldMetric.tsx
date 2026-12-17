import { SCRVUSD_YIELD_TITLE } from '@/llamalend/constants'
import { useScrvUsdStatistics } from '@/llamalend/queries/scrvusd-statistics.query'
import { ScrvUsdYieldTooltipContent } from '@/llamalend/tooltips/ScrvUsdYieldTooltipContent'
import { HeaderTooltipOptions } from '@/llamalend/tooltips/tooltip.utils'
import { SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import { Metric } from '@ui/components/Metric'
import type { MetricCategory } from '@ui/components/metric-categories'
import { TokenIcon } from '@ui/components/TokenIcon'
import { mapQuery } from '@ui/features/queries/util'
import { formatCappedRateValue } from '@ui/lib/rates.utils'

export const ScrvUsdYieldMetric = ({ category }: { category: MetricCategory }) => (
  <Metric
    category={category}
    testId="market-scrvusd-yield"
    label={SCRVUSD_YIELD_TITLE}
    value={mapQuery(useScrvUsdStatistics({}), ({ apyProjected }) => apyProjected)}
    valueOptions={{ unit: 'percentage', abbreviate: false, formatter: formatCappedRateValue }}
    icon={<TokenIcon blockchainId="ethereum" token={{ address: SCRVUSD_VAULT_ADDRESS }} />}
    valueTooltip={{ title: SCRVUSD_YIELD_TITLE, body: <ScrvUsdYieldTooltipContent />, ...HeaderTooltipOptions }}
  />
)
