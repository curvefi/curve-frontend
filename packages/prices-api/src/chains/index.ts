import { fetchJson } from '@primitives/fetch.utils'
import { getHost, type Chain, type Options } from '..'
import * as Schema from './schema'

export type * from './schema'

export async function getSupportedChains(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/chains/`, options)

  return Schema.getSupportedChainsResponse.parse(response)
}

export async function getChainInfo(blockchainId: Chain, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/chains/${blockchainId}`, options)

  return Schema.getChainInfoResponse.parse(response)
}

export async function getTxs(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/chains/activity/transactions`, options)

  return Schema.getTransactionsResponse.parse(response)
}

export async function getUsers(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/chains/activity/users`, options)

  return Schema.getUsersResponse.parse(response)
}

export async function getPoolFilters(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/chains/pool_filters`, options)

  return Schema.getPoolFiltersResponse.parse(response)
}
