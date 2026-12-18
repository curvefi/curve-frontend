import { RouteProviderLabels } from '@evm-ui/widgets/RouteProvider/RouteProviders'
import {
  THIRD_PARTY_ROUTES_DISCLAIMER_TITLE,
  ThirdPartyRoutesDisclaimer,
} from '@evm-ui/widgets/RouteProvider/third-party-routes.disclaimer'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import type { ExternalRouteProvider } from '@primitives/router.utils'
import { ModalDialog } from '@ui/components/ModalDialog'
import { CheckboxField } from '@ui/features/forms/controls/CheckboxField'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useSwitch } from '@ui/hooks/useSwitch'
import { joinWithAnd, t } from '@ui/lib/i18n'

const { Spacing } = SizesAndSpaces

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
  const names = joinWithAnd(providers.map(provider => RouteProviderLabels[provider]))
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
        title={THIRD_PARTY_ROUTES_DISCLAIMER_TITLE}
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
        <ThirdPartyRoutesDisclaimer />
      </ModalDialog>
    </Stack>
  )
}
