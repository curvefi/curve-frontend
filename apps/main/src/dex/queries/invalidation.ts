import { invalidatePoolInvariant } from '@/dex/features/liquidity-density/queries/pool-invariant.query'
import type { PoolParams, UserChainParams, UserPoolParams } from '@evm-ui/queries/query-types'
import { resetCampaignsExternal } from '@ui/features/campaigns/campaigns-external.query'
import { resetCampaignsPoolsMerkl } from '@ui/features/campaigns/campaigns-pools-merkl.query'
import { resetLitePoolList } from '@ui/features/pool-list/queries/lite-pool-list.query'
import {
  getPoolListRootQueryKey,
  resetPoolChains,
  resetLitePoolChains,
} from '@ui/features/pool-list/queries/pool-list.query'
import {
  resetUserFullPoolPositions,
  invalidateUserFullPoolPositions,
} from '@ui/features/pool-list/queries/user-full-pool-positions.query'
import { queryClient } from '@ui/features/queries/query-client'
import { invalidatePoolClaimableCrv, invalidatePoolClaimableRewards } from './claim/pool-claimable.query'
import { invalidateDepositBonus } from './deposit/deposit-bonus.query'
import { invalidateDepositExpectedLp } from './deposit/deposit-expected.query'
import { resetPoolAddresses } from './pool-addresses.query'
import { invalidatePoolCurrencyReserves } from './pool-currency-reserves.query'
import { invalidatePoolFutureAGammaTime } from './pool-future-a-gamma-time.query'
import { invalidatePoolGaugeStatus } from './pool-gauge-status.query'
import { invalidatePoolParameters } from './pool-parameters.query'
import { invalidatePoolRewardsApy } from './pool-rewards-apy.query'
import { invalidatePoolTotalStaked } from './pool-total-staked.query'
import { invalidateSwapPriceImpact } from './swap/swap-price-impact.query'
import { invalidateSwapQuote } from './swap/swap-quote.query'
import { resetUserLitePoolPositions, invalidateUserLitePoolPositions } from './user-lite-pool-positions.query'
import { invalidateUserPoolBalancesQuery } from './user-pool-balances.query'
import { invalidateUserPoolBoostQuery, resetUserPoolBoostQuery } from './user-pool-boost.query'
import { getUserPoolClaimablesQueryKey } from './user-pool-claimables.query'
import { invalidateUserPoolLiquidityUsdQuery } from './user-pool-liquidity-usd.query'
import { invalidateUserPoolShareQuery } from './user-pool-share.query'
import { invalidateWithdrawBonus } from './withdraw/withdraw-bonus.query'
import { invalidateWithdrawExpectedLp } from './withdraw/withdraw-expected.query'
import { invalidateWithdrawMaxAmounts } from './withdraw/withdraw-max-amounts.query'
import { invalidateWithdrawOneCoinQuote } from './withdraw/withdraw-one-coin-quote.query'

/** Compatibility helper that refreshes user-pool-info method queries and the user's pool positions. */
export const invalidateUserPoolInfo = async (params: UserPoolParams) => {
  await Promise.all([
    invalidateUserPoolBalancesQuery(params),
    invalidateUserPoolLiquidityUsdQuery(params),
    invalidateUserPoolShareQuery(params),
    invalidateUserPoolBoostQuery(params),
    invalidatePoolClaimableCrv(params),
    invalidatePoolClaimableRewards(params),
    invalidateUserFullPoolPositions(params),
    invalidateUserLitePoolPositions(params),
    queryClient.invalidateQueries({ queryKey: [getUserPoolClaimablesQueryKey(params)] }),
  ])
}

export const invalidatePoolInfo = async (params: PoolParams) =>
  await Promise.all([
    invalidateDepositBonus(params, { partial: true }),
    invalidateDepositExpectedLp(params, { partial: true }),
    invalidateWithdrawBonus(params, { partial: true }),
    invalidateWithdrawExpectedLp(params, { partial: true }),
    invalidateWithdrawMaxAmounts(params, { partial: true }),
    invalidateSwapQuote(params, { partial: true }),
    invalidateSwapPriceImpact(params, { partial: true }),
    invalidateWithdrawOneCoinQuote(params, { partial: true }),
    invalidatePoolParameters(params),
    invalidatePoolInvariant(params),
    invalidatePoolFutureAGammaTime(params),
    invalidatePoolCurrencyReserves(params),
    invalidatePoolGaugeStatus(params),
    invalidatePoolRewardsApy(params),
    invalidatePoolTotalStaked(params),
  ])

export const resetPoolLists = (params: UserChainParams) =>
  Promise.all([
    queryClient.resetQueries({ queryKey: [getPoolListRootQueryKey(params)] }),
    queryClient.resetQueries({ queryKey: [getUserPoolClaimablesQueryKey(params)] }),
    resetUserPoolBoostQuery(params),
    resetPoolAddresses(params),
    resetLitePoolList(params),
    resetPoolChains(params),
    resetLitePoolChains(params),
    resetUserFullPoolPositions(params),
    resetUserLitePoolPositions(params),
    resetCampaignsExternal(params),
    resetCampaignsPoolsMerkl(params),
  ])
