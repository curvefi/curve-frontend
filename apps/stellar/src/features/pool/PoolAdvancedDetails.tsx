import { asAddress, stellarAddressDisplay } from '@/stellar/features/connect-wallet/address'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import { STELLAR_POOL_TYPE_LABEL } from '@/stellar/lib/pool.constants'
import { usePoolInfo } from '@/stellar/queries/pool/pool-info.query'
import { usePoolSnapshot } from '@/stellar/queries/pool/pool-snapshot.query'
import { usePoolVirtualPrice } from '@/stellar/queries/pool/pool-virtual-price.query'
import type { PoolQuery } from '@/stellar/queries/query-types'
import type { LitePool } from '@curvefi/prices-api/pools'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { AdvancedDetails } from '@ui/features/pool/advanced-details/AdvancedDetails'
import type { PoolToken } from '@ui/features/pool-forms/PoolTokenInput'
import { combineQueries } from '@ui/features/queries/combine'
import { constQ, fallbackQ, mapQuery, q, type QueryProp } from '@ui/features/queries/util'
import { useCurrentDate } from '@ui/hooks/useCurrentDate'
import { decimalDiv, decimalPercent } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'

const hasRampFinished = (futureATime: number, currentDate: Date) => futureATime <= currentDate.valueOf()

export const PoolAdvancedDetails = ({
  network,
  pool,
  tokens,
  litePool,
}: PoolQuery & { tokens: QueryProp<PoolToken>[] | undefined; litePool: QueryProp<LitePool | null> }) => {
  const currentDate = useCurrentDate()
  const params = { network, pool }
  const info = usePoolInfo(params)
  const snapshot = usePoolSnapshot({ ...params, decimals: mapQuery(info, ({ coin_decimals }) => coin_decimals) })

  const tokenSymbols = tokens?.map(({ data }, index) => data?.symbol ?? t`Token ${index + 1}`)
  return (
    <AdvancedDetails
      chainId={STELLAR_NETWORKS[network].chainId}
      isLoading={snapshot.isLoading || info.isLoading}
      info={{
        poolType: fallbackQ(
          mapQuery(litePool, pool => notFalsy(STELLAR_POOL_TYPE_LABEL, pool?.isMetaPool && t`Metapool`).join(', ')),
          constQ(STELLAR_POOL_TYPE_LABEL),
        ),
      }}
      contracts={{ poolAddress: asAddress(pool), lpTokenAddress: asAddress(pool) }}
      prices={{ tokenSymbols, tokenAddresses: info.data?.coins.map(asAddress) }}
      parameters={{
        A: combineQueries([snapshot, info], ({ A }, { scales }) => decimalDiv(A, scales.amplification_scale)).data,
        offpegFeeMultiplier: snapshot.data?.offpegFeeMultiplier,
        initial_A: combineQueries([snapshot, info], ({ initial_A }, { scales }) =>
          decimalDiv(initial_A, scales.amplification_scale),
        ).data,
        initial_A_time: snapshot.data?.initial_A_time,
        future_A: combineQueries([snapshot, info], ({ future_A }, { scales }) =>
          decimalDiv(future_A, scales.amplification_scale),
        ).data,
        future_A_time: snapshot.data?.future_A_time,
        formatADisplay: value => formatNumber(value, 'pool.parameter'),
        rampADetails: mapQuery(snapshot, ({ future_A_time, isRampUp }) => ({
          isFutureATimePassedToday: hasRampFinished(future_A_time, currentDate),
          isRampUp,
        })).data,
        ammFee: combineQueries([snapshot, info], ({ ammFee }, { scales }) =>
          decimalPercent(ammFee, scales.fee_denominator),
        ),
        daoFee: combineQueries([snapshot, info], ({ daoFee }, { scales }) =>
          decimalPercent(daoFee, scales.fee_denominator),
        ),
        virtualPrice: q(usePoolVirtualPrice(params)),
      }}
      addressDisplay={stellarAddressDisplay}
    />
  )
}
