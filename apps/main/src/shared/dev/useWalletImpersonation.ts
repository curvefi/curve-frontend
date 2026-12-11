import { useEffect } from 'react'
import { custom, fallback, getAddress, http, isAddress, type Chain } from 'viem'
import {
  createImpersonationConnector,
  IMPERSONATION_CONNECTOR_ID,
} from '@evm-ui/features/connect-wallet/lib/wagmi/impersonation-connector'
import { WAGMI_HTTP_OPTIONS } from '@evm-ui/features/connect-wallet/lib/wagmi/transports'
import { assert, maybe } from '@primitives/objects.utils'
import { useImpersonatedAddress } from '@ui/features/storage/useLocalStorage'
import { connect, disconnect, type Config } from '@wagmi/core'

const readOnlyTransport = (_address: string, chain: Chain) => {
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
    window.setImpersonatedUser = (value?: string) => {
      assert(value == null || isAddress(value), 'Invalid impersonation address')
      setAddress(maybe(value, getAddress))
    }
    return () => {
      delete window.setImpersonatedUser
    }
  }, [setAddress])

  useEffect(() => {
    if (!config) return
    const sync = async () => {
      const connection = [...config.state.connections.values()].find(c => c.connector.id === IMPERSONATION_CONNECTOR_ID)
      if (!address) {
        return maybe(connection, ({ connector }) => disconnect(config, { connector }))
      }
      if (!connection)
        return connect(config, {
          connector: createImpersonationConnector({ account: address, transport: readOnlyTransport }),
          chainId: config.state.chainId,
        })

      const { connector, accounts } = connection
      if (accounts[0] !== address) connector.onAccountsChanged([address])
      if (config.state.current !== connector.uid) return connect(config, { connector })
    }
    const syncWallet = () => {
      void sync().catch(error => console.error('Unable to impersonate user', error))
    }
    if (config.state.status === 'connecting' || config.state.status === 'reconnecting') {
      const unsubscribe = config.subscribe(
        state => state.status,
        status => {
          if (status === 'connecting' || status === 'reconnecting') return
          unsubscribe()
          syncWallet()
        },
      )
      return unsubscribe
    }
    syncWallet()
  }, [config, address])
}

declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- Extend the browser Window interface.
  interface Window {
    setImpersonatedUser?: (address?: string) => void
  }
}
