import { addQueryString, fetchJson } from '@primitives/fetch.utils'
import { getHost, type Options } from '..'
import { paginate } from '../paginate'
import * as Schema from './schema'

export type * from './schema'

export async function getByChain(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/chains/fees`, options)

  return Schema.getByChainResponse.parse(response)
}

export async function getTopPools(chain: string, numPools = 10, options?: Options) {
  const chainStr = chain === 'mainnet' ? 'ethereum' : chain
  const host = getHost(options)

  const response = await fetchJson(`${host}/v1/chains/${chainStr}`, options)

  return Schema.getTopPoolsResponse.parse(response).slice(0, numPools)
}

export async function getCrvUsdWeekly(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/fees/crvusd/weekly`, options)

  return Schema.getCrvUsdWeeklyResponse.parse(response)
}

export async function getPoolsWeekly(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/fees/pools/weekly`, options)

  return Schema.getPoolsWeeklyResponse.parse(response)
}

export async function getCushions(chain: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/fees/${chain}/pending`, options)

  return Schema.getCushionsResponse.parse(response)
}

export async function getDistributionsPage(
  { page = 1, per_page = 100 }: { page?: number; per_page?: number } = {},
  options?: Options,
) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/fees/distributions${addQueryString({ page, per_page })}`, options)

  return Schema.getDistributionsResponse.parse(response)
}

export const getDistributions = async (options?: Options) =>
  paginate((page, perPage) => getDistributionsPage({ page, per_page: perPage }, options), { page: 1 })

export async function getCowSwapSettlements(timestamp?: number, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(
    `${host}/v1/dao/fees/settlements${timestamp ? '?timestamp=' + timestamp.toString() : ''}`,
    options,
  )

  return Schema.getCowSwapSettlementsResponse.parse(response)
}

export async function getFeesCollected(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/fees/collected`, options)

  return Schema.getFeesCollectedResponse.parse(response)
}

export async function getFeesStaged(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/fees/staged`, options)

  return Schema.getFeesStagedResponse.parse(response)
}
