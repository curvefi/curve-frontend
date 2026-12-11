import { useMemo } from 'react'
import { useTheme } from '@mui/material'
import type { BandsChartPalette } from '../types'

/**
 * Hook to get the bands chart palette
 * @returns The bands chart palette
 */
export const useBandsChartPalette = (): BandsChartPalette => {
  const theme = useTheme()

  return useMemo(
    () => ({
      marketBandColor: theme.design.Chart.Surfaces[1],
      userCollateralShareColor: theme.design.Chart.Lines[1],
      userBorrowedShareColor: theme.design.Chart.Lines[2],
      liquidationBandOutlineColor: theme.design.Chart.Candles.Negative,
    }),
    [theme.design],
  )
}
