import { selectedNetwork } from '@creit.tech/stellar-wallets-kit/state'
import { type ModuleInterface, ModuleType } from '@creit.tech/stellar-wallets-kit/types'
import { IMPERSONATION_CONNECTOR_ID } from '@ui/features/impersonation/useImpersonationForm'

const readOnly = () => Promise.reject(new Error('Impersonation is read-only'))

/** A wallet-kit module for viewing an account without a browser wallet or signing keys. */
export const createImpersonatedWallet = (address: string): ModuleInterface => ({
  productId: IMPERSONATION_CONNECTOR_ID,
  productName: 'Impersonation',
  productUrl: 'https://stellar.org',
  productIcon: '',
  moduleType: ModuleType.HOT_WALLET,
  isAvailable: () => Promise.resolve(false), // Selected through the footer, not the wallet picker.
  getAddress: () => Promise.resolve({ address }),
  getNetwork: () => Promise.resolve({ network: selectedNetwork.value, networkPassphrase: selectedNetwork.value }),
  signTransaction: readOnly,
  signAuthEntry: readOnly,
  signMessage: readOnly,
  signAndSubmitTransaction: readOnly,
})
