import { Banner } from '@ui/features/banners/Banner'
import { useImpersonatedAddress } from '@ui/features/storage/useLocalStorage'
import { t } from '@ui/lib/i18n'

export const ImpersonationBanner = () => {
  const [address, setAddress] = useImpersonatedAddress()
  return (
    address && (
      <Banner severity="warning" buttonText={t`Stop impersonating`} onClick={() => setAddress(undefined)}>
        {t`Impersonation active - read-only view.`}
      </Banner>
    )
  )
}
