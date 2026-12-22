import { STELLAR_NETWORKS_BY_ID } from '@/stellar/lib/networks'
import type { Address } from '@primitives/address.utils'
import { assert, maybe, type Nullish } from '@primitives/objects.utils'
import { shortenString } from '@primitives/string.utils'
import { isAccountAddress } from './stellar-wallet-kit/wallet'

export type StellarAddress = `G${string}` // todo: rename to StellarUser
export type StellarContract = `C${string}`
export type StellarSecret = `S${string}`

/** Contract StrKey format; checksum verification belongs to the Stellar SDK. */
export const STELLAR_CONTRACT_PATTERN = /^C[A-D][A-Z2-7]{54}$/

/**
 * Wrapper to 'convert' Stellar address to EVM addresses (typescript only).
 * TODO: Remove this and make shared code accept either a generic or an union.
 */
export const asAddress = <T extends StellarAddress | StellarContract | Nullish>(address: T) =>
  maybe(address, a => a as string as Address)

/** Validates Stellar address format and cast as EVM address. */
export const isValidAddress = (address: string): address is Address => isAccountAddress(address)

/** Restores the Stellar contract type after crossing a shared EVM-address UI boundary. */
export const asStellarContract = <T extends Address | Nullish>(address: T) =>
  maybe(address, a => a as string as StellarContract)

export const shortenAddress = <T extends StellarAddress | StellarContract | Nullish>(address: T) =>
  maybe(address, shortenString)

export const formatAddress = asStellarContract

const getExplorerUrl = (chainId: number) =>
  assert(
    STELLAR_NETWORKS_BY_ID[chainId as keyof typeof STELLAR_NETWORKS_BY_ID],
    `Unknown stellar chain ${chainId}`,
  ).explorerUrl.replace(/\/$/, '')

export const stellarAddressDisplay = {
  shortenAddress: (address: Address) => shortenAddress(asStellarContract(address)),
  formatAddress: (address: string) => address,
  scanAddressPath: (chainId: number, address: Address) =>
    `${getExplorerUrl(chainId)}/${address.startsWith('G') ? 'account' : 'contract'}/${address}`,
  scanTokenPath: (chainId: number, address: Address) => `${getExplorerUrl(chainId)}/contract/${address}`,
  scanTxPath: (chainId: number, txHash: string) => `${getExplorerUrl(chainId)}/tx/${txHash}`,
}
