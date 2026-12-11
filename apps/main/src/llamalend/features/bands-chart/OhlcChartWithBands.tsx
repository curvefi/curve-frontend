import { useMemo, useState } from 'react'
import { EvmChartStateWrapper } from '@evm-ui/shared/ui/EvmChartStateWrapper'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Popper from '@mui/material/Popper'
import { maybes } from '@primitives/objects.utils'
import type { PriceProfileHover } from '@ui/features/candle-chart/CandleChart'
import { PRICE_PROFILE_WIDTH_RATIO } from '@ui/features/candle-chart/custom-series/priceProfileSeries'
import { OhlcChart, type OhlcChartProps } from '@ui/features/candle-chart/OhlcChart'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { toPriceProfile } from './bands-price-profile'
import { useBandsChartPalette } from './hooks/useBandsChartPalette'
import { TooltipContent } from './TooltipContent'
import type { BandsChartToken, ChartDataPoint } from './types'

type OhlcChartWithBandsProps = {
  ohlcChartProps: OhlcChartProps
  bands: QueryProp<ChartDataPoint[]>
  showBands: boolean
  collateralToken: BandsChartToken
  borrowToken: BandsChartToken
}

/** Candle chart with the market's and user's LLAMMA bands on the same price axis. */
export const OhlcChartWithBands = ({
  ohlcChartProps,
  bands,
  showBands,
  collateralToken,
  borrowToken,
}: OhlcChartWithBandsProps) => {
  const palette = useBandsChartPalette()
  const [hover, setHover] = useState<PriceProfileHover>()
  const visibleBands = showBands ? bands.data : undefined
  const priceProfile = useMemo(() => visibleBands && toPriceProfile(visibleBands, palette), [visibleBands, palette])
  const hoveredBand = visibleBands?.find(({ n }) => `${n}` === hover?.id)

  return (
    <Box sx={{ position: 'relative' }}>
      <OhlcChart {...ohlcChartProps} priceProfile={priceProfile} onPriceProfileHover={setHover} />
      {showBands && !bands.data?.length && (
        <Box sx={{ position: 'absolute', top: 0, right: 0, width: `${PRICE_PROFILE_WIDTH_RATIO * 100}%` }}>
          <EvmChartStateWrapper
            query={bands}
            height={ohlcChartProps.chartHeight}
            emptyState={{ description: t`No active bands for this market` }}
            errorState={{ description: t`Failed to load bands chart data` }}
          >
            {() => null}
          </EvmChartStateWrapper>
        </Box>
      )}
      {maybes([hoveredBand, hover], (band, { clientX, clientY }) => (
        <Popper
          open
          placement="right"
          anchorEl={{ getBoundingClientRect: () => new DOMRect(clientX, clientY) }}
          modifiers={[
            { name: 'offset', options: { offset: [0, 16] } },
            { name: 'preventOverflow', options: { altAxis: true, tether: false } },
          ]}
          sx={{ zIndex: 'tooltip', pointerEvents: 'none' }}
        >
          <Paper elevation={2}>
            <TooltipContent data={band} collateralToken={collateralToken} borrowToken={borrowToken} />
          </Paper>
        </Popper>
      ))}
    </Box>
  )
}
