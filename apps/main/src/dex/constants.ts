import { dexPages } from '@evm-ui/shared/routes'
import type { Address } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'

export const GAS_BUFFER = '1.8'

export const CREATE_DISABLED_TOKENS: Partial<Record<number, Address[]>> = {
  [Chain.Ethereum]: [
    '0x075b1bb99792c9e1041ba13afef80c91a1e70fb3',
    '0x051d7e5609917bd9b73f04bac0ded8dd46a74301',
    '0xfe18be6b3bd88a2d2a7f928d00292e7a9963cfc6',
  ],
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
