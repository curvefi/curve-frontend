import { type ReactNode, useEffect, useState } from 'react'
import type { PositionStatus } from '@/llamalend/health.utils'
import type { UserPositionStatusKey } from '@/llamalend/llamalend.types'
import { getPositionStatusContent } from '@/llamalend/position-status-content'
import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { positionStatusTooltip } from '@/llamalend/tooltips/PositionStatusTooltip'
import { useLlamalendHealthTables } from '@evm-ui/hooks/useFeatureFlags'
import { Typography } from '@mui/material'
import { maybe } from '@primitives/objects.utils'
import { UserPositionIndicator, type ColorState } from '@ui/features/tables/UserPositionIndicator'
import { Duration } from '@ui/features/themes/design/0_primitives'
import { t } from '@ui/lib/i18n'

/**
 * Creates a flicker effect by toggling between orange and red colors
 * @returns Cleanup function to stop the flicker interval
 */
const flickerEffect = (
  setState: (value: (prevState: ColorState) => ColorState) => void,
  duration = Duration.Flicker,
) => {
  let timeoutId: ReturnType<typeof setTimeout>
  const flicker = () => {
    setState((prev: ColorState) => (prev === 'orange' ? 'red' : 'orange'))
    timeoutId = setTimeout(flicker, duration)
  }
  flicker()
  return () => clearTimeout(timeoutId)
}

type ColorEffect = (set: (value: (prev: ColorState) => ColorState) => void) => void | (() => void)

const setInfo: ColorEffect = set => set(() => 'info')
const statusColorEffect: Record<UserPositionStatusKey, ColorEffect> = {
  healthy: setInfo,
  softLiquidation: flickerEffect,
  incompleteConversion: flickerEffect,
  fullyConverted: flickerEffect,
  hardLiquidation: flickerEffect,
}

const positionStatusColorEffect: Record<PositionStatus, ColorEffect> = {
  liquidatable: flickerEffect,
  inRange: flickerEffect,
  belowRange: flickerEffect,
  nearRange: setInfo,
  aboveRange: setInfo,
}

type IndicatorContent = { colorEffect: ColorEffect; title: string; body: ReactNode | undefined }

/** The dot shows the position status, or only a title when the status is unknown */
const getPositionStatusIndicator = (status: PositionStatus | undefined): IndicatorContent =>
  maybe(status, status => ({ colorEffect: positionStatusColorEffect[status], ...positionStatusTooltip(status) })) ?? {
    colorEffect: setInfo,
    title: t`You have a position here`,
    body: undefined,
  }

const getLegacyStatusIndicator = (
  status: UserPositionStatusKey | undefined,
  { collateral, borrowed }: LlamaMarketRow['assets'],
): IndicatorContent => {
  const { colorEffect, title, description } = maybe(status, status => ({
    colorEffect: statusColorEffect[status],
    ...getPositionStatusContent(collateral.symbol, borrowed.symbol)[status],
  })) ?? {
    colorEffect: setInfo,
    title: t`Position active`,
    description: t`You have an active position in this market.`,
  }
  return {
    colorEffect,
    title,
    body: (
      <Typography variant="bodySRegular" sx={{ fontWeight: t => t.typography.fontWeightMedium }}>
        {description}
      </Typography>
    ),
  }
}

export const UserMarketPositionIndicator = ({ market }: { market: LlamaMarketRow }) => {
  // No status while the stats load or after they failed, and supply positions have no stats
  const { legacyStatus, positionHealth } = market.positionQueries.stats.data ?? {}
  const { colorEffect, title, body } = useLlamalendHealthTables()
    ? getPositionStatusIndicator(positionHealth?.status)
    : getLegacyStatusIndicator(legacyStatus, market.assets)
  const [colorState, setColorState] = useState<ColorState>('info')
  useEffect(() => colorEffect(setColorState), [colorEffect])
  return <UserPositionIndicator colorState={colorState} tooltipTitle={title} tooltipBody={body} />
}
