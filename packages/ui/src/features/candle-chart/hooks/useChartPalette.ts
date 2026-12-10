import { useMemo } from 'react'
import { alpha, useTheme } from '@mui/material/styles'

export type ChartColors = {
  backgroundColor: string
  lineColor: string
  textColor: string
  gridLine: string
  green: string
  red: string
  cursorLabel: string
  cursorVertLine: string
  volumeRed: string
  volumeGreen: string
  oraclePrice: string
  rangeBackground: string
  rangeLineTop: string
  rangeLineBottom: string
  rangeBackgroundFuture: string
  rangeLineFutureTop: string
  rangeLineFutureBottom: string
}

export function useChartPalette(): ChartColors {
  const theme = useTheme()
  return useMemo(() => {
    const {
      design: {
        Color: { Neutral },
        Chart: {
          Candles: { Negative, Positive },
          LiquidationZone: { Current, CurrentBottomLine, CurrentTopLine, Future, FutureLine },
        },
        Layer: Layer,
      },
      palette: {
        primary: { main: primary },
        text: { highlight, tertiary },
      },
    } = theme

    return {
      backgroundColor: Layer[1].Fill,
      lineColor: primary,
      textColor: tertiary,
      gridLine: Neutral[300],
      green: Positive,
      red: Negative,
      cursorLabel: highlight,
      // Covers the hovered candle, so it has to be see-through.
      cursorVertLine: alpha(highlight, 0.27),
      volumeRed: Negative,
      volumeGreen: Positive,
      oraclePrice: primary,
      rangeBackground: Current,
      rangeLineTop: CurrentTopLine,
      rangeLineBottom: CurrentBottomLine,
      rangeBackgroundFuture: Future,
      rangeLineFutureTop: FutureLine,
      rangeLineFutureBottom: FutureLine,
    }
  }, [theme])
}
