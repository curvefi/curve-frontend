import type { ReactNode } from 'react'
import type { PoolQuery } from '@/stellar/queries/query-types'
import type { LitePool } from '@curvefi/prices-api/pools'
import Stack from '@mui/material/Stack'
import type { Decimal } from '@primitives/decimal.utils'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { PoolPositionDetails } from '@ui/features/pools/position-details/PoolPositionDetails'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { useLiquidityDetails } from './useLiquidityDetails'

const menu = [{ value: 'liquidityDetails', label: t`Liquidity Details`, component: PoolPositionDetails }]

const Content = ({ children }: { children: ReactNode }) => (
  <Stack sx={{ backgroundColor: t => t.design.Layer[1].Fill }}>{children}</Stack>
)

export const UserPosition = ({
  litePool,
  totalUsd,
  network,
  pool,
}: PoolQuery & { litePool: QueryProp<LitePool | null>; totalUsd: QueryProp<Decimal> }) => {
  const details = useLiquidityDetails({ network, pool }, litePool, totalUsd)
  return (
    details.hasPosition && (
      <Stack>
        <Tabs menu={menu} params={{ blockchainId: network, ...details }} ContentWrapper={Content} />
      </Stack>
    )
  )
}
