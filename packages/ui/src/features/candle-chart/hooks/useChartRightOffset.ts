import type { IChartApi } from 'lightweight-charts'
import { useEffect, useRef, type RefObject } from 'react'

const DEFAULT_OFFSET_RATIO = 0.1

type Params = {
  chartRef: RefObject<IChartApi | null>
  hasSeriesData: boolean
  /** Free space after the last candle, as a share of the chart width. */
  offsetRatio?: number
}

export const useChartRightOffset = ({ chartRef, hasSeriesData, offsetRatio = DEFAULT_OFFSET_RATIO }: Params) => {
  const appliedRatioRef = useRef(0)

  // Apply right-side spacing once the chart has data and a non-zero rendered width, and again when the ratio changes.
  useEffect(() => {
    if (!chartRef.current || !hasSeriesData || appliedRatioRef.current === offsetRatio) return

    const timeScale = chartRef.current.timeScale()
    let frame = 0
    const applyRightOffset = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!chartRef.current || appliedRatioRef.current === offsetRatio) return

        const chartWidth = timeScale.width()
        const barSpacing = timeScale.options().barSpacing

        if (chartWidth > 0 && barSpacing > 0) {
          // Shift by the difference, so a user who scrolled back keeps their place.
          const addedBars = (chartWidth * (offsetRatio - appliedRatioRef.current)) / barSpacing
          timeScale.scrollToPosition(timeScale.scrollPosition() + addedBars, false)
          appliedRatioRef.current = offsetRatio
        }
      })
    }

    timeScale.subscribeSizeChange(applyRightOffset)
    applyRightOffset()

    return () => {
      // A pending frame would scroll a removed chart and mark the offset as applied.
      cancelAnimationFrame(frame)
      timeScale.unsubscribeSizeChange(applyRightOffset)
    }
  }, [chartRef, hasSeriesData, offsetRatio])
}
