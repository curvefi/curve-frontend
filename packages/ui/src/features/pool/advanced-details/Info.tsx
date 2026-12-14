import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import type { Address } from '@primitives/address.utils'
import { maybe, type Nullish } from '@primitives/objects.utils'
import { SectionContentCard } from '@ui/components/SectionContentCard'
import { ActionInfo } from '@ui/features/forms/action-info/ActionInfo'
import { AddressActionInfo } from '@ui/features/forms/action-info/AddressActionInfo'
import { toQuery, constQ, type QueryOrValue } from '@ui/features/queries/util'
import type { AddressDisplay } from '@ui/lib/address'
import { t } from '@ui/lib/i18n'

export type InfoProps = {
  chainId: number
  poolType: QueryOrValue<string | Nullish>
  basePoolAddress?: Address
  registryAddress?: Address
  vyperVersion?: string | null
  addressDisplay: AddressDisplay
}

export const Info = ({
  chainId,
  poolType,
  basePoolAddress,
  registryAddress,
  vyperVersion,
  addressDisplay,
}: InfoProps) => (
  <Card size="extraSmall" variant="inline">
    <CardHeader title={t`Info`} />
    <CardContent component={SectionContentCard}>
      <ActionInfo label={t`Pool type`} value={toQuery(poolType)} />

      {maybe(basePoolAddress, address => (
        <AddressActionInfo chainId={chainId} title={t`Basepool`} address={address} display={addressDisplay} />
      ))}

      {maybe(vyperVersion, x => (
        <ActionInfo label={t`Vyper version`} value={constQ(x)} />
      ))}

      {maybe(registryAddress, address => (
        <AddressActionInfo chainId={chainId} title={t`Registry`} address={address} display={addressDisplay} />
      ))}
    </CardContent>
  </Card>
)
