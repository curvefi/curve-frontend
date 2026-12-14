import type { Nullish } from './objects.utils'

export type Hex = `0x${string}` // // Same as viem without the dependency
export type Address = Hex

export type Token = { symbol: string; address: Address }

export const EVM_ADDRESS_HEX_PATTERN = /^0x[a-fA-F0-9]{40}$/
/** Stellar account/contract format; checksum verification belongs to the SDK. */
export const STELLAR_ADDRESS_PATTERN = /^[GC][A-D][A-Z2-7]{54}$/
export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

/** Compare two addresses, similar to `viem` but it works for both Stellar and EVM. */
export const isAddressEqual = <T extends string>(address1: T, address2: T | Nullish) =>
  address1.toLowerCase() === address2?.toLowerCase()
