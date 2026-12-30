import { fetchJson } from '@primitives/fetch.utils'
import { getHost, type Options } from '..'
import { getTimeRange } from '../timestamp'
import * as Schema from './schema'

export type * from './schema'

export async function getStatistics(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/crvusd/savings/statistics`, options)
  return Schema.getStatisticsResponse.parse(response)
}

export async function getEvents(page: number, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/crvusd/savings/events?page=${page}&per_page=10`, options)
  return Schema.getEventsResponse.parse(response)
}

export async function getYield(
  aggNumber = 1,
  aggUnit = 'hour',
  startDate?: number,
  endDate?: number,
  options?: Options,
) {
  const host = getHost(options)

  const { start, end } = getTimeRange({ daysRange: 10 })

  const response = await fetchJson(
    `${host}/v1/crvusd/savings/yield?agg_number=${aggNumber}&agg_units=${aggUnit}&start=${startDate ?? start}&end=${endDate ?? end}`,
    options,
  )
  return Schema.getYieldResponse.parse(response)
}

export async function getRevenue({ page, perPage = 100 }: { page: number; perPage?: number }, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/crvusd/savings/revenue?page=${page}&per_page=${perPage}`, options)
  return Schema.getRevenueResponse.parse(response)
}

export async function getUserStats(userAddress: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/crvusd/savings/${userAddress}/stats`, options)
  return Schema.getUserStatsResponse.parse(response)
}
