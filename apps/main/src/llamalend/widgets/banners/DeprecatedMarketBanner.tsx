import { DeprecatedMarketAlert } from '@/llamalend/markets.constants'
import Button from '@mui/material/Button'
import { RouterLink } from '@ui/components/RouterLink'
import { Banner } from '@ui/features/banners/Banner'
import { t } from '@ui/lib/i18n'

export const DeprecatedMarketBanner = ({ message, url, migrationUrl }: DeprecatedMarketAlert) => (
  <Banner
    severity="warning"
    subtitle={message}
    learnMoreUrl={url}
    actions={
      migrationUrl && (
        <Button component={RouterLink} href={migrationUrl} color="ghost" variant="link" size="extraSmall">
          {t`Go to v2 market`}
        </Button>
      )
    }
  >
    {t`Deprecated market`}
  </Banner>
)
