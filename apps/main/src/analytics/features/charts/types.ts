/** Not advised to use directly, because if we ever expand this we need to check if all charts using this directly supports the added period. */
export type Period = '7d' | '1m' | '3m' | '6m' | '1y' | 'all'

/** Curve went live in January 2020; "all" reaches back to then. */
const CURVE_LAUNCH = Date.UTC(2020, 0, 1)

export const DAYS: Record<Period, number> = {
  '7d': 7,
  '1m': 30,
  '3m': 90,
  '6m': 180,
  '1y': 365,
  all: Math.ceil((Date.now() - CURVE_LAUNCH) / 86_400_000),
}
