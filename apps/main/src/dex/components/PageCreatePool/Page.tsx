import { CreatePool as PoolCreation } from '@/dex/components/PageCreatePool/index'
import { useCreatePoolForm } from '@/dex/features/create-pool/useCreatePoolForm'
import { useNetworkFromUrl } from '@/dex/hooks/useChainId'
import type { NetworkConfig } from '@/dex/types/main.types'
import { useCurve } from '@evm-ui/features/connect-wallet'
import { ConnectWalletPrompt } from '@evm-ui/features/connect-wallet/ui/ConnectWalletPrompt'
import { useNewPoolForms } from '@evm-ui/hooks/useFeatureFlags'
import Box from '@mui/material/Box'
import { CreatePoolForm } from '@ui/features/create-pool/CreatePoolForm'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

const CreateEvmPoolForm = ({ network }: { network: NetworkConfig }) => (
  <CreatePoolForm {...useCreatePoolForm(network)} />
)

export const PageCreatePool = () => {
  const { provider, curveApi } = useCurve()
  const network = useNetworkFromUrl()

  return useNewPoolForms() && network ? (
    <CreateEvmPoolForm key={network.chainId} network={network} />
  ) : provider && curveApi ? (
    <Box data-testid="create-pool-page" sx={{ margin: Spacing.lg }}>
      <PoolCreation curve={curveApi} />
    </Box>
  ) : (
    <ConnectWalletPrompt description="Connect wallet to access pool creation" testId="create-pool-page" />
  )
}
