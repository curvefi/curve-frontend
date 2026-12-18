import { Pages, getCurrentApp, getCurrentNetwork } from '@evm-ui/shared/routes'
import { RouteProviderLabels } from '@evm-ui/widgets/RouteProvider/RouteProviders'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { ExternalRouteProviders } from '@primitives/router.utils'
import { RouterLink } from '@ui/components/RouterLink'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { getSearchString, useLocation } from '@ui/hooks/router'
import { joinWithAnd, t, Trans } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

/** Bump when the legal text changes, so everyone who accepted the previous text is asked again. */
export const THIRD_PARTY_ROUTES_DISCLAIMER_VERSION = 1

export const THIRD_PARTY_ROUTES_DISCLAIMER_TITLE = t`Third-party routes`

/** The Terms and Conditions on the legal page of the current app and network */
const useTermsHref = () => {
  const { pathname } = useLocation()
  return (
    Pages[getCurrentApp(pathname)].legal({ blockchainId: getCurrentNetwork(pathname) ?? '' }) +
    getSearchString({ tab: 'terms' })
  )
}

/** Consent covers every third-party provider, not only those of the current market */
const PROVIDER_NAMES = joinWithAnd(ExternalRouteProviders.map(provider => RouteProviderLabels[provider]))

export const ThirdPartyRoutesDisclaimer = () => (
  <Stack sx={{ gap: Spacing.sm }}>
    <Typography variant="bodySBold">{t`Enable routes from ${PROVIDER_NAMES}?`}</Typography>
    <Typography variant="bodySRegular" color="textSecondary">
      <Trans>
        By interacting with the {PROVIDER_NAMES} API (&quot;API&quot;) you acknowledge that such API qualifies as a
        Third-Party Service as outlined in section 2.2.3 of the{' '}
        <RouterLink href={useTermsHref()} target="_blank">
          Terms and Conditions
        </RouterLink>
        .
      </Trans>
    </Typography>
    <Typography variant="bodySRegular" color="textSecondary">
      {t`The API is not being provided, operated, nor otherwise controlled by Swiss Stake AG. Swiss Stake AG is not responsible for such API and all warranties and liability with regard to the API and/or related applications, protocols, software etc. are herewith explicitly disclaimed.`}
    </Typography>
  </Stack>
)
