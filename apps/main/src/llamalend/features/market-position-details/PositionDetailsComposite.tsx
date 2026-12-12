import type { ComponentType } from 'react'
import { useConnection } from 'wagmi'
import type { ParsedUserBorrowEvent } from '@/llamalend/features/user-position-history/hooks/useUserBorrowEvents'
import type { ParsedUserSupplyEvent } from '@/llamalend/features/user-position-history/hooks/useUserSupplyEvents'
import { UserPositionLiquidationNote } from '@/llamalend/features/user-position-history/UserPositionLiquidationNote'
import { LlamaMonitorBotButton } from '@/llamalend/widgets/LlamaMonitorBotButton'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { useNewLlamalendHealth } from '@evm-ui/hooks/useFeatureFlags'
import { MarketRateType } from '@evm-ui/types/market'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import { TabsSwitcher } from '@ui/components/Tabs/TabsSwitcher'
import { PositionState } from '@ui/features/position/PositionState'
import type { QueryProp } from '@ui/features/queries/util'
import { ActivityTable } from '@ui/features/tables/activity-table/ActivityTable'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { type TabItem, useTabs } from '@ui/hooks/useTabs'
import { t } from '@ui/lib/i18n'
import { useUserBorrowActivityTable } from '../user-position-history/hooks/useUserBorrowActivityTable'
import { useUserSupplyActivityTable } from '../user-position-history/hooks/useUserSupplyActivityTable'
import { BorrowPositionDetails } from './BorrowPositionDetails'
import { PositionDetailsToggle } from './PositionDetailsToggle'
import { SupplyPositionDetails } from './SupplyPositionDetails'

type PositionEvents = {
  [MarketRateType.Borrow]: ParsedUserBorrowEvent[]
  [MarketRateType.Supply]: ParsedUserSupplyEvent[]
}

type PositionDetailsCompositeProps = {
  [T in MarketRateType]: { type: T; hasPosition: QueryProp<boolean>; events: QueryProp<PositionEvents[T]> }
}[MarketRateType]

const { Spacing } = SizesAndSpaces

const UserSupplyEventsTable = ({ eventsQuery }: { eventsQuery: QueryProp<ParsedUserSupplyEvent[]> }) => (
  <ActivityTable
    table={useUserSupplyActivityTable(eventsQuery)}
    emptyState={{ title: t`No events found` }}
    errorState={{ title: t`Could not load events` }}
  />
)

const UserBorrowEventsTable = ({ eventsQuery }: { eventsQuery: QueryProp<ParsedUserBorrowEvent[]> }) => (
  <ActivityTable
    table={useUserBorrowActivityTable(eventsQuery)}
    emptyState={{ title: t`No events found` }}
    errorState={{ title: t`Could not load events` }}
  />
)

const BorrowActivity = ({ eventsQuery }: { eventsQuery: QueryProp<ParsedUserBorrowEvent[]> }) => (
  <>
    <UserBorrowEventsTable eventsQuery={eventsQuery} />
    <CardContent>
      <UserPositionLiquidationNote />
    </CardContent>
  </>
)

const POSITION_CONFIG: {
  [T in MarketRateType]: {
    MarketPositionDetails: ComponentType
    Activity: ComponentType<{ eventsQuery: QueryProp<PositionEvents[T]> }>
  }
} = {
  [MarketRateType.Borrow]: { MarketPositionDetails: BorrowPositionDetails, Activity: BorrowActivity },
  [MarketRateType.Supply]: { MarketPositionDetails: SupplyPositionDetails, Activity: UserSupplyEventsTable },
}

const PositionTab = ({ type, hasPosition: position }: PositionDetailsCompositeProps) => {
  const { address: userAddress, isConnecting, isConnected } = useConnection()
  const { connect } = useWallet()
  const { MarketPositionDetails } = POSITION_CONFIG[type]

  return (
    <PositionState
      hasPosition={position}
      emptyState={{
        testId: `no-position-${type.toLowerCase()}`,
        description: t`Borrow with LLAMMA to stay exposed and lend assets to earn yield.`,
      }}
      wallet={{ address: userAddress, isConnecting, isConnected, connect }}
    >
      <MarketPositionDetails />
    </PositionState>
  )
}

const ActivityTab = <T extends MarketRateType>({ type, events }: { type: T; events: QueryProp<PositionEvents[T]> }) => {
  const { Activity } = POSITION_CONFIG[type]
  return (
    <Card size="small">
      <Activity eventsQuery={events} />
    </Card>
  )
}

const POSITION_TABS: TabItem<string, PositionDetailsCompositeProps>[] = [
  {
    value: 'position',
    label: t`Your position`,
    visible: ({ hasPosition, events }) => hasPosition.data !== false || !events.data?.length,
    component: PositionTab,
  },
  { value: 'activity', label: t`Activity`, visible: ({ events }) => !!events.data?.length, component: ActivityTab },
]

export const PositionDetailsComposite = (props: PositionDetailsCompositeProps) => {
  const isNewLlamalendHealth = useNewLlamalendHealth()
  const { tab, tabs, onChange, content } = useTabs({ menu: POSITION_TABS, params: props })

  return (
    <Stack>
      <Stack direction="row" sx={{ alignItems: 'end', justifyContent: 'space-between', width: '100%' }}>
        <TabsSwitcher variant="contained" value={tab.value} onChange={onChange} options={tabs} />
        {props.type === MarketRateType.Borrow && (
          <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xs }}>
            <LlamaMonitorBotButton />
            {isNewLlamalendHealth && props.hasPosition.data && (
              <PositionDetailsToggle disabled={tab.value !== 'position'} />
            )}
          </Stack>
        )}
      </Stack>
      {content}
    </Stack>
  )
}
