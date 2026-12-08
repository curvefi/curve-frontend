import type { ReactNode } from 'react'
import Stack from '@mui/material/Stack'
import { Tabs } from '@ui/components/Tabs/Tabs'
import { t } from '@ui/lib/i18n'
import { PoolPositionDetails } from './position-details/PoolPositionDetails'
import type { PoolPositionDetailsData } from './position-details/types'

type PositionTabProps = PoolPositionDetailsData & { blockchainId: string; emptyState?: ReactNode }

const PositionTab = ({ emptyState, ...details }: PositionTabProps) =>
  details.hasPosition ? <PoolPositionDetails {...details} /> : emptyState

export const UserPosition = ({
  tabLabel = t`Liquidity Details`,
  ...details
}: PositionTabProps & { tabLabel?: string }) =>
  (details.hasPosition || details.emptyState != null) && (
    <Stack>
      <Tabs menu={[{ value: 'position', label: tabLabel, component: PositionTab }]} params={details} />
    </Stack>
  )
