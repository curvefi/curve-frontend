import type { MouseEventParams, Time } from 'lightweight-charts'
import { useCallback, useMemo, useState } from 'react'
import { EvmChartStateWrapper } from '@evm-ui/shared/ui/EvmChartStateWrapper'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Popper from '@mui/material/Popper'
import { notFalsy } from '@primitives/objects.utils'
import { ChartValues } from '@ui/features/candle-chart/ChartValues'
import { OhlcChart, type OhlcChartProps } from '@ui/features/candle-chart/OhlcChart'
import { getCandleValues, getPriceFormat } from '@ui/features/candle-chart/utils'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { BANDS_WIDTH_RATIO, createBandsPrimitive } from './bands-primitive'
import { useBandsChartPalette } from './hooks/useBandsChartPalette'
import { TooltipContent } from './TooltipContent'
import type { BandsChartToken, ChartDataPoint } from './types'

/** Leaves a small gap between the last candle and the widest band. */
const RIGHT_OFFSET_RATIO = BANDS_WIDTH_RATIO + 0.03

type OhlcChartWithBandsProps = {
  ohlcChartProps: OhlcChartProps
  bands: QueryProp<ChartDataPoint[]>
  showBands: boolean
  collateralToken: BandsChartToken
  borrowToken: BandsChartToken
}

type HoveredBand = { band: ChartDataPoint; clientX: number; clientY: number }

/** Candle chart with the market's and user's LLAMMA bands on the same price axis. */
export const OhlcChartWithBands = ({
  ohlcChartProps,
  bands,
  showBands,
  collateralToken,
  borrowToken,
}: OhlcChartWithBandsProps) => {
  const palette = useBandsChartPalette()
  const [hovered, setHovered] = useState<HoveredBand>()
  const [hoveredTime, setHoveredTime] = useState<Time>()
  const primitive = useMemo(
    () => (showBands && bands.data?.length ? createBandsPrimitive(bands.data, palette) : undefined),
    [showBands, bands.data, palette],
  )
  const handleCrosshairMove = useCallback(
    ({ point, sourceEvent, time }: MouseEventParams<Time>) => {
      setHoveredTime(time)
      const band = point && primitive?.bandAt(point)
      setHovered(band && sourceEvent && { band, clientX: sourceEvent.clientX, clientY: sourceEvent.clientY })
    },
    [primitive],
  )
  const candles = ohlcChartProps.series.data?.ohlcData
  const formatPrice = useMemo(() => getPriceFormat(candles).formatter, [candles])
  // There is no hovered candle over the bands, so fall back to the latest.
  const candle = candles?.find(({ time }) => time === hoveredTime) ?? candles?.at(-1)

  return (
    <Box sx={{ position: 'relative' }}>
      <OhlcChart
        {...ohlcChartProps}
        primitive={primitive}
        onCrosshairMove={handleCrosshairMove}
        rightOffsetRatio={showBands ? RIGHT_OFFSET_RATIO : undefined}
      />
      <ChartValues rows={notFalsy(candle && getCandleValues(candle, formatPrice))} />
      {showBands && !bands.data?.length && (
        <Box sx={{ position: 'absolute', top: 0, right: 0, width: `${BANDS_WIDTH_RATIO * 100}%` }}>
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
      {primitive && hovered && (
        <Popper
          open
          placement="right"
          anchorEl={{ getBoundingClientRect: () => new DOMRect(hovered.clientX, hovered.clientY) }}
          modifiers={[
            { name: 'offset', options: { offset: [0, 16] } },
            { name: 'preventOverflow', options: { altAxis: true, tether: false } },
          ]}
          sx={{ zIndex: 'tooltip', pointerEvents: 'none' }}
        >
          <Paper elevation={2}>
            <TooltipContent data={hovered.band} collateralToken={collateralToken} borrowToken={borrowToken} />
          </Paper>
        </Popper>
      )}
    </Box>
  )
}
