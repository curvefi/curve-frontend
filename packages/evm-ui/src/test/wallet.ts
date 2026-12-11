import {
  createWalletClient,
  custom,
  fallback,
  http,
  isAddress,
  type Chain,
  type CustomTransport,
  type SendTransactionParameters,
  type TypedDataDefinition,
} from 'viem'
import { privateKeyToAccount, toAccount } from 'viem/accounts'
import { createImpersonationConnector } from '@evm-ui/features/connect-wallet/lib/wagmi/impersonation-connector'
import { WAGMI_HTTP_OPTIONS } from '@evm-ui/features/connect-wallet/lib/wagmi/transports'
import type { Hex } from '@primitives/address.utils'

export type TestWalletOptions = {
  /** Private key for local test signing, or an existing address impersonated by a custom transport (Tenderly). */
  account: Hex
  chain: Chain
  transport?: (address: Hex, chain: Chain) => CustomTransport
}

/**
 * Component tests and stories use disposable private keys for signing; Tenderly tests can impersonate existing addresses.
 * Keep both inputs here so the shared connector only receives an address and never handles private keys.
 */
export const createTestWallet = ({ account: accountHex, chain, transport }: TestWalletOptions) => {
  const account = isAddress(accountHex, { strict: false }) ? toAccount(accountHex) : privateKeyToAccount(accountHex)
  return createImpersonationConnector({
    account: account.address,
    chain,
    transport: (address, chain) => {
      const wallet = createWalletClient({ account, chain, transport: http(chain.rpcUrls.default.http[0]) })
      const signer = custom({
        request: ({ method, params = [] }: { method: string; params?: readonly unknown[] }): Promise<unknown> => {
          if (method === 'eth_sendTransaction') return wallet.sendTransaction(params[0] as SendTransactionParameters)
          if (method === 'personal_sign') return wallet.signMessage({ message: { raw: params[0] as Hex } })
          if (method === 'eth_signTypedData_v4')
            return wallet.signTypedData(JSON.parse(params[1] as string) as TypedDataDefinition)
          return Promise.reject(new Error(`Unsupported signing method: ${method}`))
        },
      })
      return fallback([
        transport?.(address, chain) ?? signer,
        ...chain.rpcUrls.default.http.map(url => http(url, WAGMI_HTTP_OPTIONS)),
      ])
    },
  })
}
