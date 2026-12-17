import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { recordEntries } from '@primitives/objects.utils'
import { Badge } from '@ui/components/Badge'
import { TokenIcon } from '@ui/components/TokenIcon'
import { TypographySkeleton } from '@ui/components/TypographySkeleton'
import type { FormValues } from '@ui/features/forms/useFormValues'
import { mapQuery } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { ASSET_CHOICES, ASSET_TYPES } from './constants'
import { getAssetChoiceUpdates } from './create-pool.utils'
import { CreatePoolOracleSetup } from './CreatePoolOracleSetup'
import type { CreatePoolAsset, CreatePoolFormProps, CreatePoolInputs, PoolAssetChoice } from './types'

const { Spacing } = SizesAndSpaces

type Props = Pick<CreatePoolFormProps, 'form' | 'inputsDisabled' | 'blockchainId'>
type RowProps = Props & { asset: CreatePoolAsset; index: number }

const AssetControl = ({ asset: { token, type, isErc4626 }, index, form, inputsDisabled }: RowProps) => {
  const update: FormValues<CreatePoolInputs>['update'] = form.update // todo: remove this cast after forms are migrated to new validation
  return type.data && type.data in ASSET_CHOICES ? (
    <ToggleButtonGroup
      exclusive
      compact
      disabled={inputsDisabled}
      value={type.data}
      aria-label={t`Asset type for ${token.symbol}`}
      onChange={(_, choice: PoolAssetChoice | null) =>
        choice && update(getAssetChoiceUpdates(index, choice), { mode: 'immediate' })
      }
    >
      {recordEntries(ASSET_CHOICES)
        .filter(([value]) => value !== 'vault' || isErc4626)
        .map(([value, { label }]) => (
          <ToggleButton key={value} size="extraSmall" value={value}>
            {label}
          </ToggleButton>
        ))}
    </ToggleButtonGroup>
  ) : (
    <TypographySkeleton
      placeholder="tokenSymbol"
      query={mapQuery(type, value => (
        <Badge component="span" size="small" label={ASSET_TYPES[value].label} />
      ))}
    />
  )
}

const TokenRow = ({ asset, ...props }: RowProps) => (
  <Stack>
    <Stack
      direction="row"
      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.xs }}
    >
      <Stack direction="row" sx={{ gap: Spacing.xxs, alignItems: 'center' }}>
        <TokenIcon blockchainId={props.blockchainId} token={asset.token} size="xs" />
        <Stack>
          <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xxs }}>
            <Typography variant="bodyMBold">{asset.token.symbol}</Typography>
            {asset.detected && <Badge size="extraSmall" color="highlight" label={t`Detected`} />}
          </Stack>
          {asset.type.data === 'rebasing' && (
            <Typography variant="bodyXsRegular" color="textSecondary">
              {t`Balance grows in wallets. The pool counts its real balance.`}
            </Typography>
          )}
        </Stack>
      </Stack>
      <AssetControl asset={asset} {...props} />
    </Stack>
    {asset.type.data === 'oracle' && <CreatePoolOracleSetup asset={asset} {...props} />}
  </Stack>
)

export const CreatePoolTokenOracles = ({ assets, ...props }: Props & { assets: (CreatePoolAsset | undefined)[] }) => (
  <Stack sx={{ gap: Spacing.xs }}>
    <Typography variant="headingXsBold" color="textSecondary">{t`Token oracles`}</Typography>
    <Divider />
    {assets.map(
      (asset, index) => asset && <TokenRow key={asset.token.address} asset={asset} index={index} {...props} />,
    )}
  </Stack>
)
