import { DeprecatedMarketAlert } from '@/llamalend/markets.constants'
import Button from '@mui/material/Button'
import { RouterLink } from '@ui/components/RouterLink'
import { Banner } from '@ui/features/banners/Banner'
import { t } from '@ui/lib/i18n'

export const DeprecatedMarketBanner = ({ message, url, v2MarketUrl }: DeprecatedMarketAlert) => (
  <Banner
    severity="warning"
    subtitle={message}
    learnMoreUrl={url}
    actions={
      v2MarketUrl && (
        <Button component={RouterLink} href={v2MarketUrl} color="ghost" variant="link" size="extraSmall">
          {t`Go to v2 market`}
        </Button>
      )
    }
  >
    {t`Deprecated market`}
  </Banner>
)
