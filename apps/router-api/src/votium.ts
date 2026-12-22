import { API_PREFIX } from '@api-server/routes.constants'
import { fetchJson } from '@primitives/fetch.utils'

export const VOTIUM_PATH = `${API_PREFIX}router/v1/votium`

// Llama Airforce doesn't allow cross-origin requests from Curve's production domains.
export const getVotiumEfficiency = async () => {
  const { dashboard } = await fetchJson<{ dashboard: { rewardPerDollarBribe: number } }>(
    'https://api.llama.airforce/dashboard/bribes-overview-votium',
    { signal: AbortSignal.timeout(10_000) },
  )
  const { rewardPerDollarBribe } = dashboard
  if (!Number.isFinite(rewardPerDollarBribe) || rewardPerDollarBribe < 0) throw new Error('Invalid Votium efficiency')
  return { rewardPerDollarBribe }
}
