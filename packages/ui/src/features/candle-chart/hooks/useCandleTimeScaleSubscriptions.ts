import type { IChartApi } from 'lightweight-charts'
import { useEffect, type RefObject } from 'react'

type Params = { chartRef: RefObject<IChartApi | null>; onVisibleLogicalRangeChange: () => void }

/** Keeps data loading tied to the time scale's visible logical range. */
export const useCandleTimeScaleSubscriptions = ({ chartRef, onVisibleLogicalRangeChange }: Params) => {
  useEffect(() => {
    if (!chartRef.current) return

    const timeScale = chartRef.current.timeScale()
    timeScale.subscribeVisibleLogicalRangeChange(onVisibleLogicalRangeChange)

    return () => {
      timeScale.unsubscribeVisibleLogicalRangeChange(onVisibleLogicalRangeChange)
    }
  }, [chartRef, onVisibleLogicalRangeChange])
}
