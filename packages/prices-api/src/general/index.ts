import { fetchJson as fetch } from '@primitives/fetch.utils'
import { getHost, type Options } from '..'
import * as Schema from './schema'

export async function getSanctionedAddresses(options?: Options) {
  const host = getHost(options)
  const response = await fetch(`${host}/v1/general/sanctioned_addresses`, options)

  return Schema.getSanctionedAddressesResponse.parse(response)
}
