import type { MarketTokensOrEmpty } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import type { LlamaMarket } from '@/llamalend/queries/market-list/llama-markets'
import type { MaxCarryApr } from '@/llamalend/tooltips/MaxCarryAprTooltip'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { MarketType } from '@evm-ui/types/market'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Stack from '@mui/material/Stack'
import type { Decimal } from '@primitives/decimal.utils'
import type { Nullish } from '@primitives/objects.utils'
import { SectionContentCard } from '@ui/components/SectionContentCard'
import type { QueryProp } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { MarketLoanParameters } from './MarketLoanParameters'
import { MarketPricesRows } from './MarketParameterRows'

type MarketParametersProps = {
  chainId: IChainId
  marketId: string | undefined
  market: MarketTemplate | Nullish
  marketType: MarketType
  apiMarket: QueryProp<LlamaMarket | null>
  tokens: MarketTokensOrEmpty
  maxLeverage?: QueryProp<{ value: Decimal } | { value: number }>
  maxReturnOnEquity?: QueryProp<MaxCarryApr>
}

export const MarketParametersSection = ({
  chainId,
  marketId,
  market,
  marketType,
  apiMarket,
  tokens,
  maxLeverage,
  maxReturnOnEquity,
}: MarketParametersProps) => (
  <Stack>
    <Card size="extraSmall" variant="inline" data-testid="market-prices-section">
      <CardHeader title={t`Prices`} />
      <CardContent component={SectionContentCard}>
        <MarketPricesRows
          chainId={chainId}
          marketId={marketId}
          enablePricePerShare={marketType === MarketType.Lend}
          apiMarket={apiMarket}
          tokens={tokens}
        />
      </CardContent>
    </Card>

    <Card size="extraSmall" variant="inline" data-testid="market-parameters-section">
      <CardHeader title={t`Parameters`} />
      <CardContent component={SectionContentCard}>
        <MarketLoanParameters
          chainId={chainId}
          marketId={marketId}
          market={market}
          apiMarket={apiMarket}
          maxLeverage={maxLeverage}
          maxReturnOnEquity={maxReturnOnEquity}
        />
      </CardContent>
    </Card>
  </Stack>
)
