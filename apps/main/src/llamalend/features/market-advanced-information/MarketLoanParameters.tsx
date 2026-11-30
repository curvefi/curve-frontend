import { useMarketParameters } from '@/llamalend/queries/market/market-parameters.query'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import { MaxLeverageTooltip } from '@/llamalend/widgets/tooltips/MaxLeverageTooltip'
import {
  MaxReturnOnEquityTooltipContent,
  type MaxReturnOnEquity,
} from '@/llamalend/widgets/tooltips/MaxReturnOnEquityTooltipContent'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { useNewLlamaMarketDetailPage } from '@evm-ui/hooks/useFeatureFlags'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { fallbackQ, mapQuery, type QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { getMaxLtv } from './market-risk-values'

export const MarketLoanParameters = ({
  chainId,
  marketId,
  apiMarket,
  maxLeverage,
  maxReturnOnEquity,
}: {
  chainId: IChainId
  marketId: string | undefined
  apiMarket: QueryProp<LlamaMarket | null>
  maxLeverage?: QueryProp<{ value: Decimal } | { value: number } | null>
  maxReturnOnEquity?: QueryProp<MaxReturnOnEquity>
}) => {
  const parameters = useMarketParameters({ chainId, marketId })
  return (
    <>
      {(!apiMarket.data || marketId) && (
        // these fields are not exposed by the API yet
        <ActionInfo
          testId="market-param-amm-swap-fee"
          label={t`AMM swap fee`}
          labelTooltip={{
            title: t`The LLAMMA fee applied when collateral is gradually converted across liquidation bands.`,
          }}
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
          title: t`The share of market interest routed to the market admin or fee receiver instead of lenders.`,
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
        labelTooltip={{
          title: t`A setting that controls how wide the liquidation bands are and how gradually soft liquidation plays out.`,
        }}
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
        labelTooltip={{ title: t`A safety buffer that lowers the maximum amount you can borrow against collateral.` }}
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
        labelTooltip={{
          title: t`A discount given to liquidators to ensure prompt liquidation when positions enter hard liquidations.`,
        }}
        value={mapQuery(
          fallbackQ(
            mapQuery(parameters, p => p.liquidation_discount),
            mapQuery(apiMarket, m => m?.parameters.liquidationDiscount),
          ),
          value => formatNumber(value, 'percent.rate'),
        )}
      />

      <MarketMaxLtvRow chainId={chainId} marketId={marketId} apiMarket={apiMarket} />

      {useNewLlamaMarketDetailPage() && (
        <>
          <ActionInfo
            testId="market-param-max-leverage"
            label={t`Max leverage`}
            labelTooltip={{ title: t`Maximum Leverage`, body: <MaxLeverageTooltip /> }}
            value={maxLeverage && mapQuery(maxLeverage, ({ value }) => formatNumber(value, 'multiplier'))}
          />
          <ActionInfo
            testId="market-param-max-roe"
            label={t`Max RoE`}
            labelTooltip={{
              title: t`Max RoE`,
              body: (
                <MaxReturnOnEquityTooltipContent
                  leverage={maxReturnOnEquity?.data?.leverage}
                  collateralApy={maxReturnOnEquity?.data?.collateralApy}
                  borrowApy={maxReturnOnEquity?.data?.borrowApy}
                />
              ),
            }}
            value={maxReturnOnEquity && mapQuery(maxReturnOnEquity, ({ value }) => formatNumber(value, 'percent.rate'))}
          />
        </>
      )}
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
      labelTooltip={{ title: t`The highest loan-to-value ratio allowed when opening or increasing a position.` }}
      valueTooltip={t`Max possible loan at N=4`}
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
