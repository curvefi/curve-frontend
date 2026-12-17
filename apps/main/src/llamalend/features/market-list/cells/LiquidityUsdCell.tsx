import type { LlamaMarketRow } from '@/llamalend/queries/market-list/llama-market-stats'
import { availableLiquidityCellTooltip } from '@/llamalend/tooltips/AvailableLiquidityTooltip'
import Box from '@mui/material/Box'
import { formatNumber } from '@primitives/number.utils'
import type { CellContext } from '@tanstack/react-table'
import { TokenInfo } from '@ui/components/TokenInfo'
import { Tooltip } from '@ui/components/Tooltip'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'

export const LiquidityUsdCell = ({ getValue, row }: CellContext<CurveTableFeatures, LlamaMarketRow, number>) => {
  const { liquidity, assets } = row.original

  return (
    <Tooltip {...availableLiquidityCellTooltip(row.original)} placement="top">
      <Box>
        <TokenInfo
          token={assets.borrowed}
          blockchainId={assets.borrowed.blockchainId}
          iconSize="sm"
          iconPosition="right"
          iconAlignment="start"
          primary={formatNumber(liquidity, 'token.compact')}
          secondary={formatNumber(getValue(), 'usd.notional')}
          sx={{ justifyContent: 'end' }}
        />
      </Box>
    </Tooltip>
  )
}
