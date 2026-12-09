import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { PositionState, type PositionWallet } from '@ui/features/position/PositionState'
import { mapQuery } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { PoolPositionDetails } from './position-details/PoolPositionDetails'
import type { PoolPositionDetailsData } from './position-details/types'

export const UserPosition = ({
  wallet,
  ...details
}: PoolPositionDetailsData & { blockchainId: string; wallet: PositionWallet }) => (
  <PositionState
    hasPosition={mapQuery(details.metrics.lpTokenTotal, () => details.hasPosition)}
    wallet={wallet}
    emptyDescription={t`Provide liquidity to a pool to see your positions here.`}
  >
    <Stack>
      <Tabs menu={[{ value: 'position', label: t`Your position`, component: PoolPositionDetails }]} params={details} />
    </Stack>
  </PositionState>
)
