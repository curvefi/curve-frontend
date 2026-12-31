import { addQueryString, fetchJson } from '@primitives/fetch.utils'
import { getHost, type Chain, type Options } from '..'
import * as Schema from './schema'

export type * from './schema'

export async function getSoftLiqRatios(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  marketAddr: string,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/${blockchainId}/${marketAddr}/soft_liquidation_ratio`,
    options,
  )
  return Schema.getSoftLiqRatiosResponse.parse(response)
}

export async function getLiqsDetailed(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  marketAddr: string,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/${blockchainId}/${marketAddr}/history/detailed`,
    options,
  )
  return Schema.getLiqsDetailedResponse.parse(response)
}

export async function getLiqsAggregate(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  marketAddr: string,
  options?: Options & { start?: number; end?: number },
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const query = addQueryString({ start: options?.start, end: options?.end })
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/${blockchainId}/${marketAddr}/history/aggregated${query}`,
    options,
  )
  return Schema.getLiqsAggregateResponse.parse(response)
}

export async function getLiqOverview(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  marketAddr: string,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/${blockchainId}/${marketAddr}/overview?fetch_on_chain=true`,
    options,
  )
  return Schema.getLiqOverviewResponse.parse(response)
}

export async function getLiqLosses(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  marketAddr: string,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/${blockchainId}/${marketAddr}/losses/history`,
    options,
  )
  return Schema.getLiqLossesResponse.parse(response)
}

export async function getLiqHealthDeciles(
  endpointParam: Schema.Endpoint,
  blockchainId: Chain,
  marketAddr: string,
  options?: Options,
) {
  const host = getHost(options)
  Schema.endpoint.parse(endpointParam)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/${blockchainId}/${marketAddr}/health/distribution`,
    options,
  )
  return Schema.getLiqHealthDecilesResponse.parse(response)
}

export async function getTotalOverview(
  { endpoint: endpointParam, ...params }: { endpoint: Schema.Endpoint; fetch_on_chain?: boolean },
  options?: Options,
) {
  params.fetch_on_chain ??= true
  Schema.endpoint.parse(endpointParam)

  const host = getHost(options)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/total_overview${addQueryString(params)}`,
    options,
  )
  return Schema.getTotalOverviewResponse.parse(response)
}

export async function getBadDebt(
  { endpoint: endpointParam, ...params }: { endpoint: Schema.Endpoint; fetch_on_chain?: boolean },
  options?: Options,
) {
  params.fetch_on_chain ??= true
  Schema.endpoint.parse(endpointParam)

  const host = getHost(options)
  const response = await fetchJson(
    `${host}/v1/${endpointParam}/liquidations/bad_debt${addQueryString(params)}`,
    options,
  )
  return Schema.getBadDebtResponse.parse(response)
}
