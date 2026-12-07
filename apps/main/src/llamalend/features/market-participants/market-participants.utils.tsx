import type { MarketToken } from '@/llamalend/llama.utils'
import type { Chain } from '@curvefi/prices-api'
import type { MarketBorrower, VaultDepositor } from '@curvefi/prices-api/llamalend'
import { useNewLlamalendHealth } from '@evm-ui/hooks/useFeatureFlags'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { type Nullish, maybe, notFalsy } from '@primitives/objects.utils'
import { MetricsGrid } from '@ui/components/MetricsGrid'
import { TokenIcon } from '@ui/components/TokenIcon'
import { constQ } from '@ui/features/queries/util'
import type { ExpandedPanelComponent } from '@ui/features/tables/ExpansionRow'
import { MetricExpandedPanel } from '@ui/features/tables/MetricExpandedPanel'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

export type ParticipantRow = { explorerUrl?: string; blockchainId: Chain }

export type BorrowerRow = Omit<MarketBorrower, 'health'> &
  ParticipantRow & {
    borrowToken: MarketToken | undefined
    collateralToken: MarketToken | undefined
    health: Decimal | undefined
    liquidationBuffer: MarketBorrower['health']
    legacyHealth: MarketBorrower['health']
  }

export type SupplierRow = VaultDepositor &
  ParticipantRow & { assetsUsd: number | undefined; borrowToken: MarketToken | undefined }

export const TokenHeader = ({
  label,
  blockchainId,
  token,
}: {
  label: string
  blockchainId: Chain
  token: MarketToken | undefined
}) => (
  <Stack direction="row" sx={{ gap: Spacing.xs, alignItems: 'center' }}>
    {label}
    <TokenIcon blockchainId={blockchainId} token={token} size="mui-md" />
  </Stack>
)

export const Percentage = ({ value }: { value: number | Nullish }) => (
  <Typography variant="tableCellValueStrong">{formatNumber(value, 'percent.value')}</Typography>
)

export const Health = ({ health }: Pick<BorrowerRow, 'health'>) => (
  <Typography variant="tableCellValue">{formatNumber(health, 'health')}</Typography>
)

export const LiquidationBuffer = ({ liquidationBuffer }: Pick<BorrowerRow, 'liquidationBuffer'>) => (
  <Typography variant="tableCellValue">{formatNumber(liquidationBuffer, 'percent.value')}</Typography>
)

export const LegacyHealth = ({ legacyHealth }: Pick<BorrowerRow, 'legacyHealth'>) => (
  <Typography variant="tableCellValue">{formatNumber(legacyHealth, 'percent.value')}</Typography>
)

export const BorrowerExpandedPanel: ExpandedPanelComponent<BorrowerRow> = ({ row: { original: borrower } }) => (
  <MetricsGrid variant="mobileRows">
    <MetricExpandedPanel
      label={notFalsy(t`Collateral`, borrower.collateralToken?.symbol && `(${borrower.collateralToken.symbol})`).join(
        ' ',
      )}
      value={borrower.collateral}
      notional={constQ({ value: borrower.collateralUsd, unit: 'dollar' })}
      icon={{ blockchainId: borrower.blockchainId, token: borrower.collateralToken }}
    />
    <MetricExpandedPanel
      label={notFalsy(t`Loan`, borrower.borrowToken?.symbol && `(${borrower.borrowToken.symbol})`).join(' ')}
      value={borrower.debt}
      notional={constQ({ value: borrower.debtUsd, unit: 'dollar' })}
      icon={{ blockchainId: borrower.blockchainId, token: borrower.borrowToken }}
    />
    {useNewLlamalendHealth() ? (
      <>
        <MetricExpandedPanel
          label={t`Health`}
          value={borrower.health}
          valueOptions={{ formatter: value => formatNumber(value, 'health') }}
        />
        <MetricExpandedPanel
          label={t`Liquidation buffer`}
          value={borrower.liquidationBuffer}
          valueOptions={{ unit: 'percentage' }}
        />
      </>
    ) : (
      <MetricExpandedPanel label={t`Health`} value={borrower.legacyHealth} valueOptions={{ unit: 'percentage' }} />
    )}
  </MetricsGrid>
)

export const SupplierExpandedPanel: ExpandedPanelComponent<SupplierRow> = ({ row: { original: supplier } }) => (
  <MetricsGrid variant="mobileRows">
    <MetricExpandedPanel
      label={notFalsy(t`Supplied`, supplier.borrowToken?.symbol && `(${supplier.borrowToken.symbol})`).join(' ')}
      value={supplier.assets}
      notional={maybe(supplier.assetsUsd, value => constQ({ value, unit: 'dollar' as const }))}
      icon={{ blockchainId: supplier.blockchainId, token: supplier.borrowToken }}
    />
  </MetricsGrid>
)
