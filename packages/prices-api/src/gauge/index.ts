import { fetchJson } from '@primitives/fetch.utils'
import { getHost, type Options } from '..'
import * as Schema from './schema'

export type * from './schema'

export async function getGauges(options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/gauges/overview`, options)

  return Schema.getGaugesResponse.parse(response)
}

export async function getGauge(gaugeAddress: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/gauges/${gaugeAddress}/metadata`, options)

  return Schema.getGaugeResponse.parse(response)
}

export async function getVotes(gaugeAddress: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/gauges/${gaugeAddress}/votes`, options)

  return Schema.getVotesResponse.parse(response)
}

export async function getWeightHistory(gaugeAddress: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/gauges/${gaugeAddress}/weight_history`, options)

  return Schema.getWeightHistoryResponse.parse(response)
}

export async function getDeployment(gaugeAddress: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/gauges/${gaugeAddress}/deployment`, options)

  return Schema.getDeploymentResponse.parse(response)
}

export async function getUserGaugeVotes(user: string, options?: Options) {
  const host = getHost(options)
  const response = await fetchJson(`${host}/v1/dao/gauges/votes/user/${user}`, options)

  return Schema.getUserGaugeVotesResponse.parse(response)
}
