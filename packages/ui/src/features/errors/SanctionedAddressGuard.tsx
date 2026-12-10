import type { ReactNode } from 'react'
import type { Address } from '@primitives/address.utils'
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
  return addresses?.some(address => address.toLowerCase() === userAddress?.toLowerCase()) ? (
    <ErrorPage
      title={t`Access restricted`}
      subtitle={t`The connected wallet address is sanctioned and cannot use this app.`}
      userAddress={userAddress}
    />
  ) : (
    children
  )
}
