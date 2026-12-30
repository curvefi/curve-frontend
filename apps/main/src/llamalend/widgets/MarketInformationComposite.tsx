import { MarketInfoLayout } from '@/llamalend/features/market-advanced-information/MarketInfoLayout'
import { MarketFaqCard } from '@/llamalend/features/market-faq/MarketFaqCard'
import { MarketParticipantsTabs } from '@/llamalend/features/market-participants/MarketParticipantsCards'
import { MarketHistoricalRatesTabs } from '@/llamalend/features/rate-breakdown/MarketRateBreakdowns'
import { MarketRateType, MarketType } from '@evm-ui/types/market'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Stack from '@mui/material/Stack'
import type { Decimal } from '@primitives/decimal.utils'
import { PAGE_SPACING } from '@ui/features/layout/DetailPageLayout/constants'
import { DetailPageSection as MarketSection } from '@ui/features/layout/DetailPageLayout/DetailPageSection'
import type { Range } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { CrvUsdPriceChart } from './CrvUsdPriceChart'
import { MarketActivityCard } from './MarketActivityCard'
import { MarketPriceChart } from './MarketPriceChart'
import { MarketRateCurveChart } from './MarketRateCurveChart'

type MarketInformationCompositeProps = {
  marketType: MarketType
  rateType: MarketRateType
  previewPrices?: Range<Decimal>
}

export const MarketInformationComposite = ({
  marketType,
  rateType,
  previewPrices,
}: MarketInformationCompositeProps) => (
  <Stack sx={{ gap: PAGE_SPACING }}>
    {rateType === MarketRateType.Borrow && (
      <MarketSection id="price-chart" component={Stack} sx={{ gap: PAGE_SPACING }}>
        <MarketPriceChart marketType={marketType} previewPrices={previewPrices} />
        {marketType === MarketType.Mint && <CrvUsdPriceChart />}
      </MarketSection>
    )}
    <MarketSection id="historical-rates" component={Stack} sx={{ gap: PAGE_SPACING }}>
      <MarketHistoricalRatesTabs rateType={rateType} />
      {marketType === MarketType.Lend && <MarketRateCurveChart />}
    </MarketSection>
    <MarketSection id="market-activity" component={Stack} sx={{ gap: PAGE_SPACING }}>
      <MarketParticipantsTabs rateType={rateType} />
      <MarketActivityCard />
    </MarketSection>
    <MarketSection id="market-parameters">
      <Card size="small" data-testid="market-parameters-card">
        <CardHeader title={t`Advanced Details`} />
        <CardContent component={Stack}>
          <MarketInfoLayout />
        </CardContent>
      </Card>
    </MarketSection>
    <MarketSection id="faqs">
      <MarketFaqCard />
    </MarketSection>
  </Stack>
)
