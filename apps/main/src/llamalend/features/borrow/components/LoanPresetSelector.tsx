import { type ReactNode, type MouseEvent, useCallback } from 'react'
import { useMarketContext } from '@/llamalend/features/market-context'
import { LIQUIDATION_RANGE_TITLE, liquidationRangeTooltip } from '@/llamalend/tooltips/LiquidationRangeTooltip'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { Tooltip } from '@ui/components/Tooltip'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { PRESET_RANGES, LoanPreset } from '../../../constants'

const PRESETS_DESCRIPTIONS = {
  [LoanPreset.Safe]: t`Default`,
  [LoanPreset.MaxLtv]: t`Max LTV`,
  [LoanPreset.Custom]: t`Custom`,
}

const { Spacing } = SizesAndSpaces

export const LoanPresetSelector = ({
  preset,
  setPreset,
  setRange,
  children,
}: {
  preset: LoanPreset | undefined
  setPreset: (value: LoanPreset) => void
  setRange: (value: number) => void
  children: ReactNode
}) => {
  const rangeTooltip = liquidationRangeTooltip(useMarketContext().bands)
  return (
    <Stack>
      <Stack sx={{ gap: Spacing.xs }}>
        <Typography variant="bodyXsRegular" color="textSecondary">
          {LIQUIDATION_RANGE_TITLE}
        </Typography>
        <ToggleButtonGroup
          exclusive
          compact
          value={preset}
          onChange={useCallback(
            (_: MouseEvent<HTMLElement>, p: LoanPreset | null) => {
              if (p == null) return
              setPreset(p)
              if (p !== LoanPreset.Custom) setRange(PRESET_RANGES[p])
            },
            [setPreset, setRange],
          )}
          aria-label={t`Loan Preset`}
          sx={{ width: '100%' }}
        >
          {Object.values(LoanPreset).map(p => (
            <Tooltip key={p} {...rangeTooltip}>
              <ToggleButton
                value={p}
                size="extraSmall"
                data-testid={`loan-preset-${p}`}
                sx={{ flex: 1, whiteSpace: 'nowrap' }}
              >
                {PRESETS_DESCRIPTIONS[p]}
              </ToggleButton>
            </Tooltip>
          ))}
        </ToggleButtonGroup>
      </Stack>
      {children}
    </Stack>
  )
}
