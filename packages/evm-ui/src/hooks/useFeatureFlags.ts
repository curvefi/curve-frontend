/**
 * Feature flag hooks centralizing release-channel based switches.
 * These return booleans indicating whether a new experience is enabled.
 */

import { useReleaseChannel } from '@ui/features/storage/useLocalStorage'
import { defaultReleaseChannel, ReleaseChannel } from '@ui/lib/env'

const isBetaChannel = (releaseChannel: ReleaseChannel) => releaseChannel === ReleaseChannel.Beta
const useBetaChannel = () => isBetaChannel(useReleaseChannel()[0])

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const useStableChannel = () => useReleaseChannel()[0] !== ReleaseChannel.Legacy

/**
 * Alpha channel works like beta for preview/localhost urls, but completely hidden in production.
 * This is used for features actively under development that are known not to be ready.
 **/
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const useAlphaChannel = () => useBetaChannel() && defaultReleaseChannel === ReleaseChannel.Beta

/** Split the LlamaLend (soon to be legacy) health into: Liquidation Buffer and Health */
export const useNewLlamalendHealth = useBetaChannel

export const useNewPoolForms = useBetaChannel

/**
 * LlamaLend leverage as collateral value ÷ equity
 * TODO: on cleanup, remove `isPositionLeveraged` and rename `isZapLeveraged` to `isLeveraged`
 */
export const useLlamalendEquityLeverage = useBetaChannel

/** LlamaLend equity and PNL (ROI %) of borrow positions */
export const useLlamalendPositionPnl = useBetaChannel

/** LlamaLend borrow and supply position tables with the position card's metrics */
const useLlamalendPositionTables = useBetaChannel

/** The new position tables need the new health */
export const useLlamalendHealthTables = () => [useNewLlamalendHealth(), useLlamalendPositionTables()].every(Boolean)
