import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { t } from '@ui/lib/i18n'
import { PoolPositionDetails } from './position-details/PoolPositionDetails'
import type { PoolPositionDetailsData } from './position-details/types'

export const UserPosition = (params: PoolPositionDetailsData) => (
  <Stack>
    <Tabs menu={[{ value: 'position', label: t`Your position`, component: PoolPositionDetails }]} params={params} />
  </Stack>
)
