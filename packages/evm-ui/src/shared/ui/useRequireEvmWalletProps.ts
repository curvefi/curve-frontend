import { useConnection } from 'wagmi'
import { useWallet } from '@evm-ui/features/connect-wallet'
import type { EmptyStateCardProps } from '@ui/components/EmptyStateCard'
import { DISCONNECTED_POSITION_CARD } from './position-card-states'

export const useRequireEvmWalletProps = (connectedProps: EmptyStateCardProps): EmptyStateCardProps => {
  const { address, isConnecting, isConnected } = useConnection()
  const { connect } = useWallet()

  return address ? connectedProps : { ...DISCONNECTED_POSITION_CARD, isConnecting, isConnected, connect }
}
