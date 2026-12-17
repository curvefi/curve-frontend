import { useMemo } from 'react'
import { custom, fallback, http, type Chain } from 'viem'
import { assert, fromEntries } from '@primitives/objects.utils'
import { useImpersonatedAddress } from '@ui/features/storage/useLocalStorage'
import { type Config, createConfig } from '@wagmi/core'
import { WAGMI_HTTP_OPTIONS } from '../lib/wagmi/transports'
import { createImpersonationConnector } from './impersonation-connector'

const readOnlyTransport = (chain: Chain) => {
  const rpc = fallback(chain.rpcUrls.default.http.map(url => http(url, WAGMI_HTTP_OPTIONS)))({ chain })
  return custom({
    request: ({ method, params }: { method: string; params?: readonly unknown[] }) => {
      assert(!/^(eth_send|eth_sign|personal_|wallet_)/.test(method), 'Impersonation is read-only')
      return rpc.request({ method, params })
    },
  })
}

/** Let Wagmi reconnect only the read-only account, without touching the regular wallet session. */
export const useImpersonationConfig = (chains: Config['chains'] | undefined) => {
  const [address, setAddress] = useImpersonatedAddress()
  return useMemo(() => {
    if (!address || !chains) return
    const transports = fromEntries(chains.map(chain => [chain.id, readOnlyTransport(chain)] as const))
    const connector = createImpersonationConnector({
      account: address,
      chain: chains[0],
      transport: (_address, chain) => transports[chain.id],
      disconnect: () => {
        setAddress(undefined)
        return Promise.resolve()
      },
    })
    return createConfig({
      chains,
      transports,
      connectors: [connector],
      multiInjectedProviderDiscovery: false,
      storage: null,
    })
  }, [address, chains, setAddress])
}
