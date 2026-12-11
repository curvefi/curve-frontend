import { type Chain, type Transport, createWalletClient, getAddress, numberToHex } from 'viem'
import { createConnector } from 'wagmi'
import type { Address } from '@primitives/address.utils'
import { assert, maybe } from '@primitives/objects.utils'

export const IMPERSONATION_CONNECTOR_ID = 'impersonation'
export type ImpersonationConnectorOptions = {
  account: Address
  chain?: Chain
  transport: (address: Address, chain: Chain) => Transport
}

type ConnectParams<T> = { chainId?: number; withCapabilities?: T }
type ConnectResult<T> = { accounts: readonly T[]; chainId: number }
type AccountWithCapabilities = { address: Address; capabilities: Record<string, unknown> }

/** Shared wallet for dev impersonation and Cypress, with no browser extension required. */
export const createImpersonationConnector = (options: ImpersonationConnectorOptions) =>
  createConnector(config => {
    const createClient = (address: Address, chain: Chain) =>
      createWalletClient({ account: address, chain, transport: options.transport(address, chain) })
    let client = createClient(getAddress(options.account), options.chain ?? config.chains[0])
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

    function connect(params: ConnectParams<true>): Promise<ConnectResult<AccountWithCapabilities>>
    function connect(params?: ConnectParams<false>): Promise<ConnectResult<Address>>
    function connect(params?: ConnectParams<boolean>): Promise<ConnectResult<Address | AccountWithCapabilities>> {
      maybe(params?.chainId, setChain)
      return Promise.resolve({
        accounts: params?.withCapabilities
          ? [{ address: client.account.address, capabilities: {} }]
          : [client.account.address],
        chainId: client.chain.id,
      })
    }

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
      onAccountsChanged: ([address]: string[]) => {
        client = createClient(getAddress(address), client.chain)
        config.emitter.emit('change', { accounts: [client.account.address] })
      },
      onChainChanged: (chainId: string) => {
        setChain(Number(chainId))
      },
      onDisconnect: () => config.emitter.emit('disconnect'),
    }
  })
