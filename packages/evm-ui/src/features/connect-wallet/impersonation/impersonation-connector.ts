import { type Chain, createWalletClient, getAddress, numberToHex, type Transport } from 'viem'
import { type Connector, createConnector } from 'wagmi'
import type { Address } from '@primitives/address.utils'
import { assert, maybe } from '@primitives/objects.utils'
import { IMPERSONATION_CONNECTOR_ID } from '@ui/features/impersonation/useImpersonationForm'

export type ImpersonationConnectorOptions = {
  account: Address
  chain: Chain
  transport: (address: Address, chain: Chain) => Transport
}

/** Shared wallet for dev impersonation and Cypress, with no browser extension required. */
export const createImpersonationConnector = (options: ImpersonationConnectorOptions) =>
  createConnector(config => {
    const createClient = (address: Address, chain: Chain) =>
      createWalletClient({ account: address, chain, transport: options.transport(address, chain) })

    let client = createClient(getAddress(options.account), options.chain) // Wagmi clients are chain-specific
    const provider = {
      request: ({ method, params }: { method: string; params?: readonly unknown[] }): Promise<unknown> => {
        if (method === 'eth_accounts' || method === 'eth_requestAccounts')
          return Promise.resolve([client.account.address])
        if (method === 'eth_chainId') return Promise.resolve(numberToHex(client.chain.id))
        return client.transport.request({ method, params })
      },
    }
    const setChain = (chainId: number) => {
      const chain = assert(
        config.chains.find(chain => chain.id === chainId),
        `Chain ${chainId} is not configured`,
      )
      client = createClient(client.account.address, chain)
      config.emitter.emit('change', { chainId })
      return chain
    }

    const connect = (params => {
      maybe(params?.chainId, setChain)
      return Promise.resolve({
        accounts: params?.withCapabilities
          ? [{ address: client.account.address, capabilities: {} }]
          : [client.account.address],
        chainId: client.chain.id,
      })
    }) as Connector['connect'] // TypeScript cannot infer wagmi's conditional accounts return type from the runtime capabilities flag.

    return {
      id: IMPERSONATION_CONNECTOR_ID,
      name: 'Impersonation',
      type: 'impersonation',
      connect,
      disconnect: () => Promise.resolve(),
      getAccounts: () => Promise.resolve([client.account.address]),
      getChainId: () => Promise.resolve(client.chain.id),
      getProvider: () => Promise.resolve(provider),
      isAuthorized: () => Promise.resolve(true),
      switchChain: ({ chainId }) => Promise.resolve().then(() => setChain(chainId)),
      onAccountsChanged: ([address]) => {
        client = createClient(getAddress(address), client.chain)
        config.emitter.emit('change', { accounts: [client.account.address] })
      },
      // Wagmi's provider event contract supplies chain IDs as strings (including hexadecimal IDs).
      onChainChanged: chainId => setChain(Number(chainId)),
      onDisconnect: () => config.emitter.emit('disconnect'),
    }
  })
