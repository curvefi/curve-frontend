import {
  type Address,
  createPublicClient,
  erc20Abi,
  formatUnits,
  http,
  isAddressEqual,
  parseAbi,
  parseUnits,
  type PublicClient,
} from 'viem'
import { mainnet } from 'viem/chains'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { oneOf } from '@cy/support/generators'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import type { CreateVirtualTestnetResponse } from '@cy/support/helpers/tenderly/vnet-create'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { MarketType, MarketVersion } from '@evm-ui/types/market'
import { CRVUSD_ADDRESS, GAUGE_CONTROLLER } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { Chain } from '@primitives/network.utils'
import { LOAN_KINDS } from '../kinds'
import { getMarketType, isActiveMarket, TEST_MARKETS, type TestMarket } from '../markets'
import { CRVUSD_DECIMALS } from './supply-setup.helpers'

export const SUPPLY_TEST_CHAIN_ID: LlamaChainId = Chain.Ethereum
export const SUPPLY_DEPOSIT: Decimal = '12.5'
export const SUPPLY_PARTIAL_WITHDRAW: Decimal = '2.5'

type SupplyMarket = TestMarket & { supplyGaugeAddress: Address }

/** Lend markets lending crvUSD with a supply gauge, so funding and amounts are the same for every market */
const isSupplyMarket = (market: TestMarket): market is SupplyMarket =>
  getMarketType(market) === MarketType.Lend &&
  isAddressEqual(market.borrowed.address, CRVUSD_ADDRESS) &&
  !!market.supplyGaugeAddress &&
  isActiveMarket(market)

export type SupplyTestMarket = SupplyMarket & { supplyApr: number }

const CONTROLLER_V2_ABI = parseAbi([
  'function available_balance() view returns (uint256)',
  'function admin_fees() view returns (uint256)',
])
// The view getter returns 0 for weeks not checkpointed yet, the write version checkpoints first.
// It's declared view so it's simulated with eth_call and batched like the other reads.
const GAUGE_CONTROLLER_ABI = parseAbi([
  'function gauge_relative_weight_write(address addr, uint256 time) view returns (uint256)',
])
const GAUGE_ABI = parseAbi(['function is_killed() view returns (bool)', 'function lp_token() view returns (address)'])
const VAULT_ABI = parseAbi(['function lend_apr() view returns (uint256)'])
const WEEK = 7n * 24n * 60n * 60n

/**
 * The rewards accrue over 7 days, so CRV emissions this week or next are enough.
 * Killed gauges keep their controller weight but mint no CRV.
 */
const hasCrvEmissions = async (client: PublicClient, gaugeAddress: Address, timestamp: bigint) => {
  const week = (timestamp / WEEK) * WEEK
  const [isKilled, weights] = await Promise.all([
    client.readContract({ address: gaugeAddress, abi: GAUGE_ABI, functionName: 'is_killed' }),
    Promise.all(
      [week, week + WEEK].map(time =>
        client.readContract({
          address: GAUGE_CONTROLLER,
          abi: GAUGE_CONTROLLER_ABI,
          functionName: 'gauge_relative_weight_write',
          args: [gaugeAddress, time],
        }),
      ),
    ),
  ])
  return !isKilled && weights.some(weight => weight > 0n)
}

// admin fees are part of the v2 available balance but can't be withdrawn
const getFreeLiquidityV2 = async (client: PublicClient, controllerAddress: Address) => {
  const [available, adminFees] = await Promise.all([
    client.readContract({ address: controllerAddress, abi: CONTROLLER_V2_ABI, functionName: 'available_balance' }),
    client.readContract({ address: controllerAddress, abi: CONTROLLER_V2_ABI, functionName: 'admin_fees' }),
  ])
  return available - adminFees
}

const getFreeLiquidity = (client: PublicClient, { kind, controller }: SupplyMarket) =>
  LOAN_KINDS[kind].version === MarketVersion.v1
    ? client.readContract({ address: CRVUSD_ADDRESS, abi: erc20Abi, functionName: 'balanceOf', args: [controller] })
    : getFreeLiquidityV2(client, controller)

/** The test withdraws its whole deposit, which needs that much unborrowed crvUSD in the market */
const hasWithdrawableLiquidity = async (client: PublicClient, market: SupplyMarket) =>
  (await getFreeLiquidity(client, market)) >= parseUnits(SUPPLY_DEPOSIT, CRVUSD_DECIMALS)

const getSupplyTestMarkets = async (client: PublicClient) => {
  const { timestamp } = await client.getBlock()
  const markets = TEST_MARKETS.filter(isSupplyMarket)
  const isEligible = await Promise.all(
    markets.map(
      async market =>
        (await hasCrvEmissions(client, market.supplyGaugeAddress, timestamp)) &&
        (await hasWithdrawableLiquidity(client, market)),
    ),
  )
  return markets.filter((_, index) => isEligible[index])
}

/**
 * Gauge weights follow the weekly veCRV votes, so the markets with CRV emissions change over time.
 * Picks a random catalog market with CRV emissions on the fork, and fails when none can run the supply tests.
 */
export const pickSupplyTestMarket = (vnet: CreateVirtualTestnetResponse) =>
  cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
    const client = createPublicClient({
      chain: mainnet,
      transport: http(getRpcUrls(vnet).publicRpcUrl),
      batch: { multicall: true },
    })
    const markets = await getSupplyTestMarkets(client)
    expect(markets, 'crvUSD lend markets with CRV emissions').to.have.length.greaterThan(0)
    const market = oneOf(...markets)
    const vaultAddress = await client.readContract({
      address: market.supplyGaugeAddress,
      abi: GAUGE_ABI,
      functionName: 'lp_token',
    })
    const supplyApr = await client.readContract({ address: vaultAddress, abi: VAULT_ABI, functionName: 'lend_apr' })
    return { ...market, supplyApr: Number(formatUnits(supplyApr, 18)) }
  })
