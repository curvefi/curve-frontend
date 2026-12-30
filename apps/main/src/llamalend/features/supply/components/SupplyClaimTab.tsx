import { useConnection } from 'wagmi'
import type { NetworkDict } from '@/llamalend/llamalend.types'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { ConnectEvmWalletButton } from '@evm-ui/features/connect-wallet/ui/ConnectEvmWalletButton'
import { EvmDataTable } from '@evm-ui/shared/ui/DataTable/EvmDataTable'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { FormContent } from '@ui/features/forms/components/FormContent'
import { BUTTON_FORM_SIZE } from '@ui/features/forms/constants'
import { FormAlerts } from '@ui/features/forms/FormAlerts'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { useMarketContext } from '../../market-context'
import { useSupplyClaimTab } from '../hooks/useSupplyClaimTab'
import { ClaimActionInfoList } from './ClaimActionInfoList'
import { TotalNotionalRow } from './columns/notional-cells'

type SupplyClaimTabProps<ChainId extends IChainId> = { networks: NetworkDict<ChainId> }

const TEST_ID_PREFIX = 'supply-claim'
const { Spacing } = SizesAndSpaces

export const SupplyClaimTab = <ChainId extends IChainId>({ networks }: SupplyClaimTabProps<ChainId>) => {
  const { chainId } = useMarketContext<ChainId>()
  const { isConnected } = useConnection()
  const network = networks[chainId]

  const {
    params,
    claimableTokens,
    isLoading,
    isCrvDisabled,
    isRewardsDisabled,
    isCrvPending,
    isRewardsPending,
    isCrvLoading,
    isRewardsLoading,
    userAddress,
    totalNotionals,
    usdRateLoading: isNotionalLoading,
    table,
    onSubmitCrv,
    onSubmitRewards,
    error,
  } = useSupplyClaimTab({ network })
  return (
    <FormContent footer={<ClaimActionInfoList params={params} isOpen={!!claimableTokens.length} />}>
      <EvmDataTable
        category="form"
        table={table}
        emptyState={{ title: t`No rewards to claim`, testId: `${TEST_ID_PREFIX}-empty-state` }}
        footerRow={
          !!claimableTokens.length &&
          !isLoading && (
            <TotalNotionalRow
              sx={{ backgroundColor: t => t.design.Table.Row.Hover }}
              totalNotionals={totalNotionals}
              isNotionalLoading={isNotionalLoading}
            />
          )
        }
      />
      {isConnected ? (
        <Stack sx={{ flexDirection: 'column', gap: Spacing.xs }}>
          <Button
            fullWidth
            type="button"
            loading={isCrvLoading}
            disabled={isCrvDisabled}
            data-testid={`${TEST_ID_PREFIX}-crv-rewards-submit-button`}
            onClick={() => void onSubmitCrv()}
            size={BUTTON_FORM_SIZE}
          >
            {isCrvPending ? t`Processing...` : t`Claim CRV rewards`}
          </Button>
          <Button
            color="secondary"
            fullWidth
            type="button"
            loading={isRewardsLoading}
            disabled={isRewardsDisabled}
            data-testid={`${TEST_ID_PREFIX}-other-rewards-submit-button`}
            onClick={() => void onSubmitRewards()}
            size={BUTTON_FORM_SIZE}
          >
            {isRewardsPending ? t`Processing...` : t`Claim other rewards`}
          </Button>
        </Stack>
      ) : (
        <ConnectEvmWalletButton />
      )}

      <FormAlerts error={error} formErrors={[]} handledErrors={[]} userAddress={userAddress} />
    </FormContent>
  )
}
