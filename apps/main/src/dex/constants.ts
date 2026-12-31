import { dexPages } from '@evm-ui/shared/routes'
import type { Address } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import type { PartialRecord } from '@primitives/objects.utils'

export const GAS_BUFFER = '1.8'

export const CREATE_DISABLED_TOKENS: PartialRecord<number, Address[]> = {
  [Chain.Ethereum]: [
    '0x075b1bb99792c9E1041bA13afEf80C91a1e70fB3',
    '0x051d7e5609917Bd9b73f04BAc0DED8Dd46a74301',
    '0xfE18be6b3Bd88A2D2A7f928d00292E7a9963CfC6',
  ],
}

export const CREATE_NATIVE_TOKEN_ALIASES: PartialRecord<number, Address[]> = {
  [Chain.Polygon]: ['0x0000000000000000000000000000000000001010'],
}

const MAIN_ROUTE = { ...dexPages, PAGE_LOCKER: '/locker', PAGE_404: '/404' }

export const ROUTE = {
  ...MAIN_ROUTE,
  PAGE_LOCKER_CREATE: '/create',
  PAGE_LOCKER_ADJUST_CRV: '/adjust_crv',
  PAGE_LOCKER_ADJUST_DATE: '/adjust_date',
} as const

export const DEFAULT_NETWORK_CONFIG = {
  poolFilters: ['all', 'usd', 'btc', 'eth', 'crypto', 'crvusd', 'tricrypto', 'stableng', 'others', 'user'],
  swapCustomRouteRedirect: {},
  createQuickList: [],
  stableswapFactory: false, // determines support in pool creation and gauge deployment
  stableswapFactoryOld: false, // determines support in pool creation and gauge deployment
  twocryptoFactoryOld: false, // determines support in pool creation and gauge deployment
  twocryptoFactory: false, // determines support in pool creation and gauge deployment
  tricryptoFactory: false, // determines support in pool creation and gauge deployment
  fxswapFactory: false, // determines support in pool creation and gauge deployment
  hasFactory: false,
}

// List of characters that are not allowed in pool names. See getPoolName() in @curvefi/api
export const INVALID_POOLS_NAME_CHARACTERS = [':'] as const satisfies string[]
