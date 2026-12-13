import type { ReactNode } from 'react'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Collapse from '@mui/material/Collapse'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { ViewMoreButton } from '@ui/features/pool/advanced-details/ViewMoreButton'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useSwitch } from '@ui/hooks/useSwitch'
import type { AddressDisplay } from '@ui/lib/address'
import { t } from '@ui/lib/i18n'
import { Contracts, type ContractsProps } from './Contracts'
import { Info, type InfoProps } from './Info'
import { Parameters, type ParametersProps } from './Parameters'
import { Prices, type PricesProps } from './Prices'

const { Spacing } = SizesAndSpaces

/** Two columns on desktop, one on mobile and desktop */
const GRID_SIZE = { mobile: 12, desktop: 6 } as const

export const AdvancedDetails = ({
  chainId,
  isLoading, // todo: get rid of this, use QueryProps for each data unit
  info,
  contracts,
  prices,
  parameters,
  addressDisplay,
  managePoolLink,
  addGaugeLink,
}: {
  chainId: number
  isLoading: boolean
  info: Omit<InfoProps, 'chainId' | 'addressDisplay'>
  contracts: Omit<ContractsProps, 'chainId' | 'addressDisplay'>
  prices: PricesProps
  parameters: ParametersProps
  addressDisplay: AddressDisplay
  managePoolLink?: ReactNode
  addGaugeLink?: ReactNode
}) => {
  const [isOpen, , , toggleOpen] = useSwitch(false)

  return (
    <Stack>
      <Card size="small">
        <CardHeader title={t`Advanced Details`} action={managePoolLink} />
        <CardContent>
          <WithSkeleton loading={isLoading} category="content.fullWidth">
            <Grid container columnSpacing={Spacing.md}>
              <Grid size={GRID_SIZE}>
                <Stack>
                  <Contracts chainId={chainId} {...contracts} addressDisplay={addressDisplay} />
                  {!contracts.gauge && addGaugeLink}
                </Stack>
              </Grid>

              <Grid size={GRID_SIZE}>
                <Info chainId={chainId} {...info} addressDisplay={addressDisplay} />
              </Grid>
            </Grid>

            <Collapse in={isOpen}>
              <Grid container columnSpacing={Spacing.md}>
                <Grid size={GRID_SIZE}>
                  <Parameters {...parameters} />
                </Grid>

                <Grid size={GRID_SIZE}>
                  <Prices {...prices} />
                </Grid>
              </Grid>
            </Collapse>
          </WithSkeleton>
        </CardContent>
      </Card>

      {!isLoading && <ViewMoreButton isOpen={isOpen} onClick={toggleOpen} />}
    </Stack>
  )
}
