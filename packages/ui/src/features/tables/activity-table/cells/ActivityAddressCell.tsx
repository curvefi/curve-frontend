import type { CellContext } from '@tanstack/react-table'
import type { CurveTableFeatures } from '@ui/features/tables/data-table.utils'
import { AddressCell } from '../../AddressCell'
import { getActivityTableMeta } from '../table-meta'
import type { ActivityRow } from '../types'

export const ActivityAddressCell = ({ row, table }: CellContext<CurveTableFeatures, ActivityRow>) => {
  const { address } = row.original
  const {
    chainId,
    addressDisplay: { formatAddress, scanAddressPath },
  } = getActivityTableMeta(table)

  return (
    <AddressCell
      formatAddress={formatAddress}
      address={address}
      explorerUrl={scanAddressPath(chainId, address)}
      align="end"
    />
  )
}
