import { hasInterestAdminFee } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { useMarketParameters } from '@/llamalend/queries/market/market-parameters.query'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { LegacyMaxLeverageTooltipContent } from '@/llamalend/tooltips/legacy/LegacyMaxLeverageTooltipContent'
import { MARKET_PARAMETER_DESCRIPTION } from '@/llamalend/tooltips/MarketParameterTooltips'
import { maxCarryAprTooltip, MAX_CARRY_APR_TITLE, type MaxCarryApr } from '@/llamalend/tooltips/MaxCarryAprTooltip'
import { maxLeverageTooltip } from '@/llamalend/tooltips/MaxLeverageTooltip'
import { maxLtvTooltip } from '@/llamalend/tooltips/MaxLtvTooltip'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { useLlamalendEquityLeverage } from '@evm-ui/hooks/useFeatureFlags'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import type { Nullish } from '@primitives/objects.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { fallbackQ, mapQuery, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { getMaxLtv } from './market-risk-values'

export const MarketLoanParameters = ({
  chainId,
  marketId,
  market,
  apiMarket,
  maxLeverage,
  maxReturnOnEquity,
}: {
  chainId: IChainId
  marketId: string | undefined
  market: MarketTemplate | Nullish
  apiMarket: QueryProp<LlamaMarket | null>
  maxLeverage?: QueryProp<{ value: Decimal } | { value: number }>
  maxReturnOnEquity?: QueryProp<MaxCarryApr>
}) => {
  const parameters = useMarketParameters({ chainId, marketId })
  return (
    <>
      {(!apiMarket.data || marketId) && (
        // these fields are not exposed by the API yet
        <ActionInfo
          testId="market-param-amm-swap-fee"
          label={t`AMM swap fee`}
          labelTooltip={{ title: MARKET_PARAMETER_DESCRIPTION.ammFee }}
          value={mapQuery(
            mapQuery(parameters, d => d.fee),
            value => formatNumber(value, 'percent.rate'),
          )}
        />
      )}

      <ActionInfo
        testId="market-param-admin-fee"
        label={t`Admin fee`}
        labelTooltip={{
          title:
            MARKET_PARAMETER_DESCRIPTION[
              hasInterestAdminFee(market, apiMarket.data) ? 'interestAdminFee' : 'ammAdminFee'
            ],
        }}
        value={mapQuery(
          fallbackQ(
            mapQuery(parameters, p => p.admin_fee),
            mapQuery(apiMarket, m => m?.parameters.adminFee),
          ),
          value => formatNumber(value, 'percent.rate'),
        )}
      />

      <ActionInfo
        testId="market-param-band-width-factor"
        label={t`Band width factor`}
        labelTooltip={{ title: MARKET_PARAMETER_DESCRIPTION.bandWidthFactor }}
        value={mapQuery(
          fallbackQ(
            mapQuery(parameters, p => p.A),
            mapQuery(apiMarket, m => m?.parameters.A),
          ),
          value => formatNumber(value, { abbreviate: false, useGrouping: false }),
        )}
      />

      <ActionInfo
        testId="market-param-loan-discount"
        label={t`Loan discount`}
        labelTooltip={{ title: MARKET_PARAMETER_DESCRIPTION.loanDiscount }}
        value={mapQuery(
          fallbackQ(
            mapQuery(parameters, p => p.loan_discount),
            mapQuery(apiMarket, m => m?.parameters.loanDiscount),
          ),
          value => formatNumber(value, 'percent.rate'),
        )}
      />

      <ActionInfo
        testId="market-param-liquidation-discount"
        label={t`Liquidation discount`}
        labelTooltip={{ title: MARKET_PARAMETER_DESCRIPTION.liquidationDiscount }}
        value={mapQuery(
          fallbackQ(
            mapQuery(parameters, p => p.liquidation_discount),
            mapQuery(apiMarket, m => m?.parameters.liquidationDiscount),
          ),
          value => formatNumber(value, 'percent.rate'),
        )}
      />

      <MarketMaxLtvRow chainId={chainId} marketId={marketId} apiMarket={apiMarket} />

      <ActionInfo
        testId="market-param-max-leverage"
        label={t`Max leverage`}
        labelTooltip={
          useLlamalendEquityLeverage()
            ? maxLeverageTooltip()
            : { title: t`Maximum Leverage`, body: <LegacyMaxLeverageTooltipContent /> }
        }
        value={maxLeverage && mapQuery(maxLeverage, ({ value }) => formatNumber(value, 'multiplier'))}
      />
      <ActionInfo
        testId="market-param-max-roe"
        label={MAX_CARRY_APR_TITLE}
        labelTooltip={maxCarryAprTooltip(maxReturnOnEquity?.data ?? {})}
        value={maxReturnOnEquity && mapQuery(maxReturnOnEquity, ({ value }) => formatNumber(value, 'percent.rate'))}
      />
    </>
  )
}

const MarketMaxLtvRow = ({
  chainId,
  marketId,
  apiMarket,
}: {
  chainId: IChainId
  marketId: string | undefined
  apiMarket: QueryProp<LlamaMarket | null>
}) => {
  const parameters = useMarketParameters({ chainId, marketId })

  return (
    <ActionInfo
      testId="market-param-max-ltv"
      label={t`Max LTV`}
      labelTooltip={maxLtvTooltip()}
      valueTooltip={t`At 4 bands`}
      value={mapQuery(
        fallbackQ(
          mapQuery(parameters, ({ A, loan_discount }) => getMaxLtv(A, loan_discount)),
          mapQuery(apiMarket, m => m?.maxLtv),
        ),
        value => formatNumber(value, 'percent.rate'),
      )}
    />
  )
}
