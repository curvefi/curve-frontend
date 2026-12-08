import { SCRVUSD_YIELD_TITLE } from '@/llamalend/constants'
import { useScrvUsdStatistics } from '@/llamalend/queries/scrvusd-statistics.query'
import { SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import { Metric } from '@ui/components/Metric'
import type { MetricCategory } from '@ui/components/metric-categories'
import { TokenIcon } from '@ui/components/TokenIcon'
import { mapQuery } from '@ui/features/queries/util'
import { formatCappedRateValue } from '@ui/lib/rates.utils'
import { ScrvUsdYieldTooltipContent } from './tooltips/ScrvUsdYieldTooltipContent'
import { HeaderTooltipOptions } from './tooltips/tooltip.utils'

export const ScrvUsdYieldMetric = ({ category }: { category: MetricCategory }) => (
  <Metric
    category={category}
    testId="market-scrvusd-yield"
    label={SCRVUSD_YIELD_TITLE}
    value={mapQuery(useScrvUsdStatistics({}), ({ apyProjected }) => apyProjected)}
    valueOptions={{ unit: 'percentage', abbreviate: false, formatter: formatCappedRateValue }}
    icon={<TokenIcon blockchainId="ethereum" token={{ address: SCRVUSD_VAULT_ADDRESS }} size="mui-sm" />}
    valueTooltip={{ title: SCRVUSD_YIELD_TITLE, body: <ScrvUsdYieldTooltipContent />, ...HeaderTooltipOptions }}
  />
)
