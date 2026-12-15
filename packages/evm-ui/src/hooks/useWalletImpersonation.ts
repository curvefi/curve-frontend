import { useEffect } from 'react'
import { custom, fallback, http, type Chain } from 'viem'
import { createImpersonationConnector } from '@evm-ui/features/connect-wallet/impersonation/impersonation-connector'
import { WAGMI_HTTP_OPTIONS } from '@evm-ui/features/connect-wallet/lib/wagmi/transports'
import { assert, maybe } from '@primitives/objects.utils'
import { IMPERSONATION_CONNECTOR_ID } from '@ui/features/impersonation/useImpersonationForm'
import { useImpersonatedAddress } from '@ui/features/storage/useLocalStorage'
import { connect, disconnect, type Config } from '@wagmi/core'

const readOnlyTransport = (chain: Chain) => {
  const rpc = fallback(chain.rpcUrls.default.http.map(url => http(url, WAGMI_HTTP_OPTIONS)))({ chain })
  return custom({
    request: ({ method, params }: { method: string; params?: readonly unknown[] }) => {
      assert(!/^(eth_send|eth_sign|personal_|wallet_)/.test(method), 'Impersonation is read-only')
      return rpc.request({ method, params })
    },
  })
}

/** Storage-driven impersonation, composed separately from normal wallet configuration. */
export const useWalletImpersonation = (config: Config | undefined) => {
  const [address, setAddress] = useImpersonatedAddress()
  useEffect(() => {
    if (!config) return
    const sync = async () => {
      const connection = [...config.state.connections.values()].find(c => c.connector.id === IMPERSONATION_CONNECTOR_ID)
      if (!address) {
        return maybe(connection, ({ connector }) => disconnect(config, { connector }))
      }
      if (!connection) {
        return connect(config, {
          connector: createImpersonationConnector({
            account: address,
            // eslint-disable-next-line @typescript-eslint/require-await -- connector expects a promise
            disconnect: async () => setAddress(undefined),
            chain: assert(
              config.chains.find(chain => chain.id === config.state.chainId),
              'Chain is not configured',
            ),
            // Read-only RPC is chain-specific; signing transports also use the account argument.
            transport: (_address, chain) => readOnlyTransport(chain),
          }),
          chainId: config.state.chainId,
        })
      }

      const { connector, accounts } = connection
      if (accounts[0] !== address) connector.onAccountsChanged([address])
      if (config.state.current !== connector.uid) return connect(config, { connector })
    }

    const syncWallet = () => void sync().catch(error => console.error('Unable to impersonate user', error))
    // Wait for wallet restoration to finish before changing the active connection.
    if (['connecting', 'reconnecting'].includes(config.state.status)) {
      const unsubscribe = config.subscribe(
        state => state.status,
        status => {
          if (['connecting', 'reconnecting'].includes(status)) return
          unsubscribe()
          syncWallet()
        },
      )
      return unsubscribe
    }
    syncWallet()
  }, [config, address, setAddress])
}
