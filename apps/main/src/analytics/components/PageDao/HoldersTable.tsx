import { useMemo, useState } from 'react'
import { useVeCrvHoldersQuery } from '@/dao/entities/vecrv-holders'
import { formatHolderName } from '@/dao/utils'
import { daoPages } from '@evm-ui/shared/routes'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import type { Address } from '@primitives/address.utils'
import { formatDate } from '@primitives/date.utils'
import { formatNumber } from '@primitives/number.utils'
import { SearchField } from '@ui/components/SearchField'
import { mapQuery } from '@ui/features/queries/util'
import { createAppColumnHelper, useCurveTable } from '@ui/features/tables/data-table.utils'
import { DataTable } from '@ui/features/tables/DataTable'
import { t } from '@ui/lib/i18n'

type HolderRow = {
  rank: number
  user: string
  name: string
  veCrv: number
  share: number
  locked: number
  unlockTime: number | null
  url: string
}

const column = createAppColumnHelper<HolderRow>()
const numeric = { type: 'numeric' } as const

const columns = column.columns([
  column.accessor('rank', { header: '#', cell: ({ getValue }) => getValue() }),
  column.accessor('name', { header: t`Holder`, cell: ({ getValue }) => getValue(), enableSorting: false }),
  column.accessor('veCrv', {
    header: t`veCRV`,
    cell: ({ getValue }) => formatNumber(getValue(), 'token.compact'),
    meta: numeric,
  }),
  column.accessor('share', {
    id: 'share',
    header: t`% veCRV`,
    cell: ({ getValue }) => formatNumber(getValue(), 'percent.value'),
    meta: numeric,
  }),
  column.accessor('locked', {
    header: t`CRV locked`,
    cell: ({ getValue }) => formatNumber(getValue(), 'token.compact'),
    meta: numeric,
  }),
  column.accessor('unlockTime', {
    header: t`Unlocks`,
    cell: ({ getValue }) => {
      const time = getValue()
      return time ? formatDate(time) : '–'
    },
    meta: numeric,
  }),
  // hidden: only here so the search also matches the full address
  column.accessor('user', { header: '', cell: () => null, enableSorting: false }),
])

/** Every veCRV holder; rows open the holder's Governance page. */
export function HoldersTable() {
  const holders = useVeCrvHoldersQuery({})
  const [search, setSearch] = useState('')
  const query = useMemo(
    () =>
      mapQuery(holders, data =>
        data
          .toSorted((a, b) => Number(b.weightRatio) - Number(a.weightRatio))
          .map((h, i): HolderRow => ({
            rank: i + 1,
            user: h.user,
            name: formatHolderName(h.user),
            veCrv: Number(h.weight),
            share: Number(h.weightRatio),
            locked: Number(h.locked),
            unlockTime: h.unlockTime ?? null,
            url: daoPages.user({ userAddress: h.user as Address }),
          })),
      ),
    [holders],
  )
  const table = useCurveTable({
    columns,
    query,
    state: { globalFilter: search, columnVisibility: { user: false } },
    initialState: { sorting: [{ id: 'share', desc: true }], pagination: { pageIndex: 0, pageSize: 20 } },
    globalFilterFn: 'includesString',
    meta: { getRowHref: ({ url }: HolderRow) => url },
  })
  return (
    <Card size="small">
      <CardHeader
        title={t`veCRV holders`}
        action={
          <SearchField placeholder={t`Search address or name`} value={search} onSearch={setSearch} size="small" />
        }
      />
      <DataTable
        table={table}
        emptyState={{ title: t`No holders match` }}
        errorState={{ title: t`Could not load veCRV holders` }}
      />
    </Card>
  )
}
