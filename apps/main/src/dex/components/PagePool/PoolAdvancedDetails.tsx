import { type Address, getAddress, isAddressEqual, zeroAddress } from 'viem'
import { formatCryptoA, FXSWAP } from '@/dex/components/PageCreatePool/constants'
import { AddGaugeLink } from '@/dex/components/PagePool/components/AddGaugeLink'
import { ManagePoolLink } from '@/dex/components/PagePool/components/ManagePoolLink'
import { usePoolContext } from '@/dex/features/pool-context'
import { useBasePools } from '@/dex/queries/base-pools.query'
import { usePoolGaugeStatus } from '@/dex/queries/pool-gauge-status.query'
import { usePoolParameters } from '@/dex/queries/pool-parameters.query'
import type { PoolTemplate } from '@curvefi/api/lib/pools'
import type { Chain as BlockchainId } from '@curvefi/prices-api'
import { evmAddressDisplay } from '@evm-ui/utils'
import { dayjs } from '@evm-ui/utils/dayjs'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { maybe, maybes, notFalsy } from '@primitives/objects.utils'
import { AdvancedDetails } from '@ui/features/pools/advanced-details/AdvancedDetails'
import { usePoolMetadata } from '@ui/features/pools/queries/pool-metadata.query'
import { usePoolSnapshots } from '@ui/features/pools/queries/pool-snapshots.query'
import { fallbackQ, mapQuery, q } from '@ui/features/queries/util'
import { amount, decimal } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'

const getPoolType = ({ pool, tokenCount, isFxSwap }: { pool: PoolTemplate; tokenCount: number; isFxSwap: boolean }) => {
  if (isFxSwap) return t`FXSwap`
  if ('isLlamma' in pool && pool.isLlamma) return 'Llamma'
  if (!pool.isCrypto && !pool.isNg) return t`Stableswap`
  if (!pool.isCrypto && pool.isNg) return t`Stableswap-NG`
  if (pool.isCrypto && !pool.isNg && tokenCount === 2) return t`2-coin Cryptoswap`
  if (pool.isCrypto && !pool.isNg && tokenCount === 3) return t`Tricrypto`
  if (pool.isCrypto && pool.isNg && tokenCount === 2) return t`2-coin Cryptoswap-NG`
  if (pool.isCrypto && pool.isNg && tokenCount === 3) return t`3-coin Cryptoswap-NG`
  return pool.implementation ?? undefined
}

/** EVM integration boundary for the otherwise chain-agnostic advanced-details feature. */
export const PoolAdvancedDetails = () => {
  const {
    chainId,
    blockchainId,
    poolAddress,
    pool: { data: pool, isLoading: poolIsLoading },
    pool: { data: { lpToken, gauge } = {} },
    tokens: { data: tokens },
    tokenAddresses: { data: tokenAddresses },
  } = usePoolContext()
  const basePools = useBasePools({ chainId })
  const metadata = usePoolMetadata({ blockchainId: blockchainId as BlockchainId, poolAddress })
  const parameters = usePoolParameters({ chainId, poolAddress })
  const gaugeStatus = q(usePoolGaugeStatus({ chainId, poolAddress }))
  const snapshots = usePoolSnapshots({ blockchainId: blockchainId as BlockchainId, poolAddress })
  const {
    priceOracle: priceOracleApi,
    priceScale: priceScaleApi,
    xcpProfit,
    xcpProfitA,
    a,
    adjustmentStep,
    allowedExtraProfit,
    feeGamma,
    maHalfTime,
    midFee,
    offpegFeeMultiplier,
    outFee,
  } = snapshots.data?.[0] ?? {}
  const { priceOracle, priceScale, A, initial_A, initial_A_time, future_A, future_A_time } = parameters.data ?? {}
  const { assetTypes, basePool, coins, implementationAddress, poolType, metapool, oracles, registry, vyperVersion } =
    metadata.data ?? {}
  // TwoCrypto v3.1 uses the same blueprint address across chains. The Prices API currently labels it FXSwap.
  const isTwoCryptoV31 = implementationAddress === '0xC3004A797Bc575c996119877AAB4E53592800A60'
  const isFxSwap = poolType === 'fxswap' && !isTwoCryptoV31

  return (
    <AdvancedDetails
      chainId={chainId}
      isLoading={poolIsLoading}
      info={{
        poolType: notFalsy(
          maybes([pool, tokens], (pool, tokens) =>
            getPoolType({ pool, isFxSwap, tokenCount: coins?.length ?? tokens.length }),
          ) ?? '-',
          metapool && t`Metapool`,
          poolAddress &&
            basePools.data?.some(basePool => isAddressEqual(basePool.pool as Address, poolAddress)) &&
            t`Basepool`,
        ).join(', '),
        basePoolAddress: maybe(basePool, getAddress),
        registryAddress: maybe(registry, getAddress),
        vyperVersion,
      }}
      contracts={{
        poolAddress: maybe(poolAddress, poolAddress => getAddress(poolAddress)),
        lpTokenAddress: maybe(lpToken, lpToken => getAddress(lpToken)),
        ...(gauge &&
          !isAddressEqual(gauge.address as Address, zeroAddress) && {
            gauge: { address: getAddress(gauge.address), status: gaugeStatus },
          }),
        oracles: assetTypes?.flatMap((assetType, index) => {
          const oracle = oracles?.[index]
          if (assetType !== 1 || !oracle?.oracleAddress || isAddressEqual(oracle.oracleAddress, zeroAddress)) return []
          const symbol = coins?.[index]?.symbol
          const title = symbol ? `${symbol} Oracle` : `Oracle ${index + 1}`
          return [{ address: getAddress(oracle.oracleAddress), title }]
        }),
      }}
      prices={{
        tokenSymbols: tokens,
        tokenAddresses: (tokenAddresses ?? []).map(getAddress),
        // Prices API snapshot values are 1e18-scaled, while pool parameters are already human-scale.
        priceOracleData: priceOracle?.length
          ? (priceOracle as Decimal[])
          : priceOracleApi?.map(price => price / 10 ** 18),
        priceScaleData: priceScale?.length ? (priceScale as Decimal[]) : priceScaleApi?.map(price => price / 10 ** 18),
        xcpProfit,
        xcpProfitA,
      }}
      parameters={{
        a,
        // Legacy snapshots put the v3.1 minimum in allowedExtraProfit and the maximum in adjustmentStep.
        adjustmentStep:
          isTwoCryptoV31 && typeof adjustmentStep === 'number'
            ? (maybe(allowedExtraProfit, (min): [number, number] => [min, adjustmentStep]) ?? adjustmentStep)
            : adjustmentStep,
        allowedExtraProfit: isTwoCryptoV31 || Array.isArray(adjustmentStep) ? undefined : allowedExtraProfit,
        feeGamma,
        maHalfTime,
        midFee,
        offpegFeeMultiplier,
        outFee,
        A: A as Decimal,
        initial_A: initial_A as Decimal,
        initial_A_time,
        future_A: future_A as Decimal,
        future_A_time,
        formatADisplay: a =>
          formatNumber(amount(!isFxSwap || a == null ? a : formatCryptoA(a, FXSWAP)), {
            abbreviate: false,
            fallback: '-',
          }),
        rampADetails: maybes([initial_A, future_A_time, future_A], (initial_A, future_A_time, future_A) => ({
          isFutureATimePassedToday: dayjs().isAfter(future_A_time, 'day'),
          isRampUp: Number(future_A) > Number(initial_A),
        })),
        ammFee: fallbackQ(
          mapQuery(parameters, ({ fee }) => decimal(fee)),
          mapQuery(snapshots, ([snapshot]) => maybe(snapshot?.fee, fee => fee / 10 ** 8)),
        ),
        daoFee: mapQuery(parameters, ({ adminFee }) => amount(adminFee)),
        virtualPrice: fallbackQ(
          mapQuery(parameters, ({ virtualPrice }) => decimal(virtualPrice)),
          mapQuery(snapshots, ([snapshot]) => maybe(snapshot?.virtualPrice, value => value / 10 ** 18)),
        ),
        gamma: amount(parameters.data?.gamma),
      }}
      addressDisplay={evmAddressDisplay}
      managePoolLink={<ManagePoolLink />}
      addGaugeLink={<AddGaugeLink />}
    />
  )
}
