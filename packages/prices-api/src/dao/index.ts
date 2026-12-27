import { fetchJson } from '@primitives/fetch.utils'
import { getHost, type Options } from '..'
import { paginate } from '../paginate'
import * as Schema from './schema'

export type * from './schema'

export async function getVotesOverview(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/votes/overview`, options)

  return Schema.getVotesOverviewResponse.parse(response)
}

export async function getLocksDaily(days: number, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/locks/daily/${days}`, options)

  return Schema.getLocksDailyResponse.parse(response)
}

export async function getUserLocks(user: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/locks/${user}`, options)

  return Schema.getUserLocksResponse.parse(response)
}

export async function getLockers(options?: Options) {
  const host = getHost(options)
  const fs = (page: number, pagination: number) =>
    fetchJson(`${host}/v1/dao/lockers?pagination=${pagination}&page=${page}`, options).then(response =>
      Schema.getLockersResponse.parse(response),
    )

  return paginate(fs, { page: 1 })
}

export async function getLockersTop(top: number, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/lockers/${top}`, options)

  return Schema.getLockersTopResponse.parse(response)
}

export async function getSupply(days: number, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/supply/${days}`, options)

  return Schema.getSupplyResponse.parse(response)
}
