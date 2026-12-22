import { getCurrentApp, getCurrentNetwork, Pages } from '@evm-ui/shared/routes'
import { RouteProviderLabels } from '@evm-ui/widgets/RouteProvider/RouteProviders'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import { type ExternalRouteProvider, ExternalRouteProviders } from '@primitives/router.utils'
import { joinButtonText } from '@primitives/string.utils'
import { ModalDialog } from '@ui/components/ModalDialog'
import { RouterLink } from '@ui/components/RouterLink'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { getSearchString, useLocation } from '@ui/hooks/router'
import { useSwitch } from '@ui/hooks/useSwitch'
import { t, Trans } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

/** Consent covers every third-party provider, not only those of the current market */
const PROVIDER_NAMES = joinButtonText(...ExternalRouteProviders.map(provider => RouteProviderLabels[provider]))

export type ThirdPartyRoutes = { isEnabled: boolean; onChange: (enabled: boolean) => void }

/**
 * Consent is only given through the disclaimer modal, so ticking the checkbox opens it instead of enabling the routes.
 * Once enabled, the routes can be switched off without confirmation.
 */
export const ThirdPartyRoutesOptIn = ({
  isEnabled,
  onChange,
  providers,
}: ThirdPartyRoutes & { providers: readonly ExternalRouteProvider[] }) => {
  const [isModalOpen, openModal, closeModal] = useSwitch(false)
  const names = joinButtonText(...providers.map(provider => RouteProviderLabels[provider]))
  const { pathname } = useLocation()
  return (
    <Stack sx={{ gap: Spacing.xs }}>
      {isEnabled ? (
        <FormControlLabel
          label={<Typography variant="bodySRegular">{t`Third-party routes on`}</Typography>}
          labelPlacement="start"
          control={
            <Switch checked onChange={() => onChange(false)} size="small" data-testid="third-party-routes-switch" />
          }
          sx={{ margin: 0, justifyContent: 'space-between' }}
        />
      ) : (
        <CheckboxField
          minHeight={SizesAndSpaces.ButtonSize.xs} // same size as the switch above to avoid layout shifts
          checked={false}
          label={t`Enable third-party routes`}
          labelVariant="bodySRegular"
          onChange={openModal}
          testIdPrefix="third-party-routes"
        />
      )}
      <Typography variant="bodyXsRegular" color="textTertiary">
        {t`Routes from ${names} are run by independent third parties, not Curve. Curve takes no liability.`}
      </Typography>
      <ModalDialog
        open={isModalOpen}
        onClose={closeModal}
        title={t`Third-party routes`}
        testId="third-party-routes-modal"
        compact
        footer={
          <Stack direction="row" sx={{ flexGrow: 1, gap: Spacing.sm }}>
            <Button color="ghost" onClick={closeModal} data-testid="third-party-routes-cancel" fullWidth>
              {t`Cancel`}
            </Button>
            <Button
              onClick={() => {
                onChange(true)
                closeModal()
              }}
              data-testid="third-party-routes-allow"
              fullWidth
            >
              {t`Allow routes`}
            </Button>
          </Stack>
        }
      >
        <Stack sx={{ gap: Spacing.sm }}>
          <Typography variant="bodySBold">{t`Enable routes from ${PROVIDER_NAMES}?`}</Typography>
          <Typography variant="bodySRegular" color="textSecondary">
            <Trans>
              By interacting with the {PROVIDER_NAMES} API (&quot;API&quot;) you acknowledge that such API qualifies as
              a Third-Party Service as outlined in section 2.2.3 of the{' '}
              <RouterLink
                href={
                  Pages[getCurrentApp(pathname)].legal({ blockchainId: getCurrentNetwork(pathname) ?? '' }) +
                  getSearchString({ tab: 'terms' })
                }
                target="_blank"
              >
                Terms and Conditions
              </RouterLink>
              .
            </Trans>
          </Typography>
          <Typography variant="bodySRegular" color="textSecondary">
            {t`The API is not being provided, operated, nor otherwise controlled by Swiss Stake AG. Swiss Stake AG is not responsible for such API and all warranties and liability with regard to the API and/or related applications, protocols, software etc. are herewith explicitly disclaimed.`}
          </Typography>
        </Stack>
      </ModalDialog>
    </Stack>
  )
}
