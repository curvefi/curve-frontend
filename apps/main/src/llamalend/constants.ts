import { MarketType } from '@evm-ui/types/market'
import type { SlippageType } from '@ui/features/forms/slippage/slippage.utils'
import { t } from '@ui/lib/i18n'

/**
 * Preset options for loan creation
 * @see PRESET_RANGES
 **/
export enum LoanPreset {
  Safe = 'Safe',
  MaxLtv = 'MaxLtv',
  Custom = 'Custom',
}

export const PRESET_RANGES = { [LoanPreset.Safe]: 50, [LoanPreset.MaxLtv]: 4, [LoanPreset.Custom]: 10 }

export const MarketTypeSuffix: Record<MarketType, string> = {
  [MarketType.Lend]: t`(Lending Markets)`,
  [MarketType.Mint]: t`(Mint Markets)`,
}

export const BORROW_RATE_TITLE = t`Borrow APR`
export const NET_BORROW_RATE_TITLE = t`Est. Net Borrow APR`
export const COLLATERAL_YIELD_TITLE = t`Collateral Yield APR`
export const NEGATIVE_NET_BORROW_APR_NOTE = t`Below 0%, yield and incentives pay you more than your interest costs. Carry APR shows the return on your equity.`
export const SUPPLY_RATE_TITLE = t`Supply APY`
export const NET_SUPPLY_RATE_TITLE = t`Total Supply APY`
export const USER_NET_SUPPLY_RATE_TITLE = t`Your total supply APY`
export const SCRVUSD_YIELD_TITLE = t`scrvUSD Yield`
export const BORROW_APR_DESCRIPTION = t`Yearly interest on your debt. The rate curve sets it from the monetary policy. It depends on utilization for lend markets and the crvUSD price peg for mint markets.`

export const LEVERAGE = 'leverage' as const satisfies SlippageType

/** Any v1 lend market created after this date is considered deprecated. */
export const LEND_V1_DEPRECATION_DATE = new Date('2025-11-12T00:00:00Z') // November 12, 2025
