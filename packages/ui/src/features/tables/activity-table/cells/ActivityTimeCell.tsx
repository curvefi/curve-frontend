import type { CellContext } from '@tanstack/react-table'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { RelativeTimeCell } from '../../cells/RelativeTimeCell'
import { getActivityTableMeta } from '../table-meta'
import type { ActivityRow } from '../types'

export const ActivityTimeCell = ({ row, table }: CellContext<CurveTableFeatures, ActivityRow>) => {
  const { timestamp, txHash } = row.original
  const { addressDisplay, chainId } = getActivityTableMeta(table)

  return (
    <RelativeTimeCell
      timestamp={new Date(timestamp)}
      txHash={txHash}
      txUrl={txHash && addressDisplay.scanTxPath(chainId, txHash)}
    />
  )
}
