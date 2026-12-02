import { ReactNode } from 'react'
import type { Address } from '@primitives/address.utils'
import { maybe, type Nullish } from '@primitives/objects.utils'
import { ExternalLink } from '@ui/components/ExternalLink'
import { ActionInfo, type ActionInfoProps } from '@ui/features/forms/action-info/ActionInfo'
import { mapQuery, type QueryOrValue, toQuery } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'

/** Addresses are normalized by the caller; this only controls their presentation. */
export type AddressDisplay = {
  shortenAddress: (address: Address) => string
  scanAddressPath: (chainId: number, address: Address) => string | undefined
}

export type AddressActionInfoProps = {
  chainId: number
  title: ReactNode
  labelTooltip?: ActionInfoProps['labelTooltip']
  size?: ActionInfoProps['size']
  address: QueryOrValue<Address | Nullish>
  display: AddressDisplay
  isBorderBottom?: boolean
  hideTooltip?: boolean
  testId?: string
}

export const AddressActionInfo = ({
  chainId,
  title,
  labelTooltip,
  size = 'medium',
  address: addressProp,
  display: { shortenAddress, scanAddressPath },
  isBorderBottom,
  hideTooltip = false,
  testId,
}: AddressActionInfoProps) => {
  const address = toQuery(addressProp)
  return (
    <ActionInfo
      testId={testId}
      label={title}
      labelTooltip={labelTooltip}
      size={size}
      value={mapQuery(address, a => a && shortenAddress(a))}
      {...maybe(address.data, address => ({
        copyValue: address,
        valueTooltip:
          !hideTooltip &&
          maybe(scanAddressPath(chainId, address), link => <ExternalLink href={link} label={t`View on explorer`} />),
      }))}
      sx={{ alignItems: 'center', ...(isBorderBottom && { borderBottom: t => `1px solid ${t.palette.divider}` }) }}
    />
  )
}
