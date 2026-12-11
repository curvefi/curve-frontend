import type { ReactNode } from 'react'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { ErrorPage } from '@ui/features/errors/ErrorPage'
import { useSanctionedAddresses } from '@ui/features/queries/sanctioned-addresses.query'
import { t } from '@ui/lib/i18n'

export const SanctionedAddressGuard = ({
  userAddress,
  children,
}: {
  userAddress: Address | undefined
  children: ReactNode
}) => {
  const { data: addresses } = useSanctionedAddresses({})
  return addresses?.some(a => isAddressEqual(a, userAddress)) ? (
    <ErrorPage
      title={t`Access restricted`}
      subtitle={t`The connected wallet address is sanctioned and cannot use this app.`}
      userAddress={userAddress}
    />
  ) : (
    // For now, we render the children even when the query is loading/errored.
    // The children are able to show much better loading states. The app should remain available even when API is offline.
    children
  )
}
