import { Stack } from '@mui/material'
import { formatDate } from '@primitives/date.utils'
import { formatNumber, UNAVAILABLE_NOTATION } from '@primitives/number.utils'
import { Subscribe } from '@tanstack/react-table'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { AddressActionInfo } from '@ui/features/forms/action-info/AddressActionInfo'
import { constQ } from '@ui/features/queries/util'
import { ExpandedPanelActions } from '@ui/features/tables/ExpandedPanelActions'
import type { ExpandedPanelComponent } from '@ui/features/tables/ExpansionRow'
import { useCurrentDate } from '@ui/hooks/useCurrentDate'
import { t } from '@ui/lib/i18n'
import { MetricExpandedPanel } from '../MetricExpandedPanel'
import { ActivityColumnId } from './columns/columns.enum'
import { ACTIVITY_TITLES } from './columns/columns.titles'
import { getActivityTableMeta } from './table-meta'
import type { ActivityRow } from './types'
import { formatActivityUsdValue, getActivityDeltaKey, getChangeColor, getTransactionActions } from './utils'

export const ActivityExpandedPanel: ExpandedPanelComponent<ActivityRow> = ({
  row: {
    original: { deltas, timestamp, valueUsd, address, txHash },
  },
  table,
}) => {
  const currentDate = useCurrentDate()
  const { addressDisplay, chainId, blockchainId } = getActivityTableMeta(table)
  const txUrl = txHash ? addressDisplay.scanTxPath(chainId, txHash) : undefined

  return (
    <Stack>
      <ActionInfo label={ACTIVITY_TITLES[ActivityColumnId.Time]} value={constQ(formatDate(timestamp, 'long'))} />
      <AddressActionInfo
        chainId={chainId}
        title={ACTIVITY_TITLES[ActivityColumnId.Address]}
        address={address}
        display={addressDisplay}
      />
      <Subscribe
        source={table.atoms.columnVisibility}
        selector={() => table.getColumn(ActivityColumnId.Value)?.getIsVisible()}
      >
        {showValue =>
          showValue && (
            <ActionInfo
              label={t`Value`}
              value={constQ(
                formatActivityUsdValue(
                  { amount: deltas.find(({ amount }) => amount !== 0)?.amount, amountUsd: valueUsd, timestamp },
                  currentDate,
                  'usd.amount',
                ),
              )}
            />
          )
        }
      </Subscribe>
      {deltas.length ? (
        <MetricsGrid variant="mobileRows">
          {deltas.map(({ label, token, amount, amountColor, amountUsd }, index) => (
            <MetricExpandedPanel
              key={getActivityDeltaKey(label, token?.address, index)}
              label={token?.symbol && token.symbol !== label ? `${label} (${token.symbol})` : label}
              value={amount}
              valueOptions={{
                formatter: value => formatNumber(value, 'token.delta'),
                color: amountColor ?? getChangeColor(amount, 'success', 'error'),
              }}
              // Skip undefined only so the formatter can show Processing for null prices.
              notional={
                (amountUsd !== undefined &&
                  constQ(formatActivityUsdValue({ amount, amountUsd, timestamp }, currentDate, 'usd.amount'))) ||
                undefined
              }
              icon={{ blockchainId, token }}
            />
          ))}
        </MetricsGrid>
      ) : (
        <ActionInfo label={t`Amount`} value={constQ(UNAVAILABLE_NOTATION)} />
      )}
      {txUrl && <ExpandedPanelActions actions={getTransactionActions(txUrl)} />}
    </Stack>
  )
}
