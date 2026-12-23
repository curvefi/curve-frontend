import type { Address, Hex } from '@primitives/address.utils'
import { addQueryString, fetchJson as fetch } from '@primitives/fetch.utils'
import { getHost, type Chain, type Options } from '..'
import { getTimeRange } from '../timestamp'
import * as Schema from './schema'

export type * from './schema'

export async function getLoanDistribution(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  controller: string,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const response = await fetch(`${host}/v1/${endpointParam}/markets/${blockchainId}/${controller}/loans/distribution`)

  return Schema.getLoanDistributionResponse.parse(response)
}

type GetOracleParams = {
  endpoint: Schema.Endpoint
  blockchainId: Chain
  controller: Address
  interval: number
  units?: 'day' | 'hour' | 'minute'
  start?: number
  end?: number
}

export async function getOracle(
  { endpoint: endpointParam, blockchainId, controller, interval, units = 'hour', start, end }: GetOracleParams,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)

  const range = getTimeRange({ start, end })

  const params = new URLSearchParams({
    agg_number: interval.toString(),
    agg_units: units,
    start: range.start.toString(),
    end: range.end.toString(),
  })

  const response = await fetch(`${host}/v1/${endpointParam}/oracle_ohlc/${blockchainId}/${controller}?${params}`, {
    signal: options?.signal,
  })

  return Schema.getOracleResponse.parse(response)
}

export type GetMarketCollateralEventsParams = {
  endpoint: Schema.Endpoint
  blockchainId: Chain
  controller: Address
  page?: number
  perPage?: number
}

export async function getMarketCollateralEvents(
  { endpoint: endpointParam, blockchainId, controller, page = 1, perPage = 10 }: GetMarketCollateralEventsParams,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const params = new URLSearchParams({ page: page.toString(), per_page: perPage.toString() })
  const response = await fetch(
    `${host}/v1/${endpointParam}/collateral_events/${blockchainId}/${controller}?${params}`,
    { signal: options?.signal },
  )

  return Schema.getMarketCollateralEventsResponse.parse(response)
}

export type GetMarketActivityParams = GetMarketCollateralEventsParams & {
  kinds?: readonly Schema.MarketActivityEvent['eventData']['kind'][]
  searchText?: string
}

export async function getMarketActivity(
  { endpoint, blockchainId, controller, page, perPage, kinds, searchText }: GetMarketActivityParams,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpoint)
  const query = addQueryString({ page, per_page: perPage, kinds, search_text: searchText })
  const response = await fetch(`${host}/v1/${endpoint}/markets/${blockchainId}/${controller}/activity${query}`, {
    signal: options?.signal,
  })

  return Schema.getMarketActivityResponse.parse(response)
}

export async function getUserMarketCollateralEvents(
  userAddr: Address,
  blockchainId: Chain,
  marketController: Address,
  txHash?: Hex, // used to let the backend know that a new transaction was created, so it can batch an update
  options?: Options,
) {
  const host = getHost(options)
  const response = await fetch(
    `${host}/v1/lending/collateral_events/${blockchainId}/${marketController}/${userAddr}${txHash ? `?new_tx=${txHash}` : ''}`,
  )

  return Schema.getUserCollateralEventsResponse.parse(response)
}

export async function getRateCurve(blockchainId: Chain, controller: string, options?: Options) {
  const host = getHost(options)
  const response = await fetch(`${host}/v1/lending/markets/${blockchainId}/${controller}/rate_curve`)

  return Schema.getRateCurveResponse.parse(response)
}
