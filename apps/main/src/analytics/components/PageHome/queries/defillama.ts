import { z } from 'zod/v4'
import { fetchJson } from '@primitives/fetch.utils'

const HOST = 'https://api.llama.fi'
export const DEFILLAMA_SLUGS = { protocol: 'curve-finance', dex: 'curve-dex' } as const

/** DefiLlama reports staking, borrowed and pool2 as extra "chains" like `Ethereum-borrowed`; those aren't TVL. */
const isChainTvl = (key: string) => !key.includes('-') && !['staking', 'borrowed', 'pool2'].includes(key)

const protocolSchema = z.object({
  chainTvls: z.record(
    z.string(),
    z.object({ tvl: z.array(z.object({ date: z.number(), totalLiquidityUSD: z.number() })) }),
  ),
})

const dexSummarySchema = z.object({
  totalDataChartBreakdown: z.array(z.tuple([z.number(), z.record(z.string(), z.record(z.string(), z.number()))])),
})

const dexOverviewSchema = z.object({ totalDataChart: z.array(z.tuple([z.number(), z.number()])) })

/** Daily TVL per chain. Time in unix ms. */
export const getCurveTvlByChain = async () => {
  const { chainTvls } = protocolSchema.parse(await fetchJson(`${HOST}/protocol/${DEFILLAMA_SLUGS.protocol}`))
  return Object.entries(chainTvls)
    .filter(([chain]) => isChainTvl(chain))
    .flatMap(([chain, { tvl }]) =>
      tvl.map(({ date, totalLiquidityUSD }) => ({ chain, time: date * 1000, tvl: totalLiquidityUSD })),
    )
}

/** Daily Curve DEX volume per chain. Time in unix ms. */
export const getCurveDexVolumeByChain = async () => {
  const { totalDataChartBreakdown } = dexSummarySchema.parse(
    await fetchJson(`${HOST}/summary/dexs/${DEFILLAMA_SLUGS.dex}?excludeTotalDataChart=true`),
  )
  return totalDataChartBreakdown.map(([date, chains]) => ({
    time: date * 1000,
    values: Object.fromEntries(
      Object.entries(chains).map(([chain, byProtocol]) => [
        chain,
        Object.values(byProtocol).reduce((a, b) => a + b, 0),
      ]),
    ),
  }))
}

/** Daily volume of all DEXs tracked by DefiLlama. Time in unix ms. */
export const getAllDexVolume = async () => {
  // The per-protocol breakdown is over 120 KB and unused here.
  const { totalDataChart } = dexOverviewSchema.parse(
    await fetchJson(`${HOST}/overview/dexs?excludeTotalDataChartBreakdown=true`),
  )
  return totalDataChart.map(([date, volume]) => ({ time: date * 1000, volume }))
}

const historicalPricesSchema = z.object({
  coins: z.record(z.string(), z.object({ prices: z.array(z.object({ timestamp: z.number(), price: z.number() })) })),
})

const PRICE_SEARCH_SECONDS = 6 * 3600

/**
 * USD prices of Ethereum tokens at the given unix times (seconds), from DefiLlama coins.
 * Returns a lookup; it gives undefined when DefiLlama has no price within 6h of that time.
 */
export const getHistoricalPrices = async (wanted: Record<string, number[]>) => {
  const coins = JSON.stringify(
    Object.fromEntries(Object.entries(wanted).map(([address, times]) => [`ethereum:${address}`, times])),
  )
  const { coins: result } = historicalPricesSchema.parse(
    await fetchJson(`https://coins.llama.fi/batchHistorical?coins=${encodeURIComponent(coins)}&searchWidth=6h`),
  )
  const byToken = new Map(
    Object.entries(result).map(([coin, { prices }]) => [coin.split(':')[1].toLowerCase(), prices]),
  )
  return (address: string, time: number) =>
    byToken.get(address.toLowerCase())?.find(p => Math.abs(p.timestamp - time) <= PRICE_SEARCH_SECONDS)?.price
}

const feesSummarySchema = z.object({
  totalAllTime: z.number(),
  totalDataChart: z.array(z.tuple([z.number(), z.number()])),
  totalDataChartBreakdown: z.array(z.tuple([z.number(), z.record(z.string(), z.record(z.string(), z.number()))])),
})

const dexLpFeesSchema = feesSummarySchema.omit({ totalDataChartBreakdown: true })

/** DefiLlama's parent `curve-finance` covers the DEX, crvUSD and LlamaLend. */
const getCurveFeesSummary = async (dataType: 'dailyFees' | 'dailySupplySideRevenue' | 'dailyHoldersRevenue') =>
  feesSummarySchema.parse(await fetchJson(`${HOST}/summary/fees/${DEFILLAMA_SLUGS.protocol}?dataType=${dataType}`))

/** Daily fees paid to LPs and to veCRV holders, plus all fees per chain. Time in unix ms. */
export const getCurveFees = async () => {
  const [all, lps, holders] = await Promise.all([
    getCurveFeesSummary('dailyFees'),
    getCurveFeesSummary('dailySupplySideRevenue'),
    getCurveFeesSummary('dailyHoldersRevenue'),
  ])
  const holdersByDay = new Map(holders.totalDataChart)
  return {
    feesAllTime: all.totalAllTime,
    bySource: lps.totalDataChart.map(([date, lp]) => ({
      time: date * 1000,
      values: { LPs: lp, veCRV: holdersByDay.get(date) ?? 0 },
    })),
    byChain: all.totalDataChartBreakdown.map(([date, chains]) => ({
      time: date * 1000,
      values: Object.fromEntries(
        Object.entries(chains).map(([chain, byProtocol]) => [
          chain,
          Object.values(byProtocol).reduce((a, b) => a + b, 0),
        ]),
      ),
    })),
  }
}

/** Fees pools paid to LPs per day, plus the all-time total. DEX only, so no crvUSD or LlamaLend interest. Time in unix ms. */
export const getDexLpFees = async () => {
  const { totalAllTime, totalDataChart } = dexLpFeesSchema.parse(
    await fetchJson(
      `${HOST}/summary/fees/${DEFILLAMA_SLUGS.dex}?dataType=dailySupplySideRevenue&excludeTotalDataChartBreakdown=true`,
    ),
  )
  return { allTime: totalAllTime, days: totalDataChart.map(([date, fees]) => ({ time: date * 1000, fees })) }
}

/** All-time Curve DEX volume. */
export const getCurveVolumeAllTime = async () =>
  z
    .object({ totalAllTime: z.number() })
    .parse(
      await fetchJson(
        `${HOST}/summary/dexs/${DEFILLAMA_SLUGS.dex}?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true`,
      ),
    ).totalAllTime

/** Current TVL of a DefiLlama protocol slug, in USD. */
export const getProtocolTvl = async (slug: string) => z.number().parse(await fetchJson(`${HOST}/tvl/${slug}`))
