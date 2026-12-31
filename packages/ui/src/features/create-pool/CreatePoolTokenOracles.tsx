import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { recordEntries } from '@primitives/objects.utils'
import { Badge } from '@ui/components/Badge'
import { ErrorIconButton } from '@ui/components/ErrorIconButton'
import { TokenIcon } from '@ui/components/TokenIcon'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { ASSET_CHOICES, ASSET_TYPES } from './constants'
import { getAssetChoiceUpdates } from './create-pool.utils'
import { CreatePoolOracleSetup } from './CreatePoolOracleSetup'
import type { CreatePoolFormProps, CreatePoolToken, PoolAssetChoice, StableSwapTokenConfig } from './types'

const { Spacing } = SizesAndSpaces

type Props = Pick<CreatePoolFormProps, 'form' | 'inputsDisabled' | 'blockchainId'>
type RowProps = Props & { token: CreatePoolToken; config: StableSwapTokenConfig; index: number }

const AssetControl = ({
  token,
  config: { type, canChangeAssetType, isErc4626 },
  index,
  form,
  inputsDisabled,
}: RowProps) =>
  !canChangeAssetType && type.data ? (
    <Badge component="span" size="small" label={ASSET_TYPES[type.data].label} />
  ) : (
    <ToggleButtonGroup
      exclusive
      compact
      disabled={inputsDisabled}
      value={type.data ?? null}
      aria-label={t`Asset type for ${token.symbol}`}
      onChange={(_, choice: PoolAssetChoice | null) =>
        choice && form.update(getAssetChoiceUpdates(index, choice), { mode: 'immediate' })
      }
    >
      {recordEntries(ASSET_CHOICES)
        .filter(([value]) => value !== 'vault' || isErc4626?.data)
        .map(([value, { label }]) => (
          <ToggleButton key={value} size="extraSmall" value={value}>
            {label}
          </ToggleButton>
        ))}
    </ToggleButtonGroup>
  )

const TokenRow = ({ token, config, ...props }: RowProps) => (
  <Stack>
    <Stack
      direction="row"
      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.xs }}
    >
      <Stack direction="row" sx={{ gap: Spacing.xxs, alignItems: 'center' }}>
        <TokenIcon blockchainId={props.blockchainId} token={token} size="xs" />
        <Stack>
          <Stack direction="row" sx={{ alignItems: 'center', gap: Spacing.xxs }}>
            <Typography variant="bodyMBold">{token.symbol}</Typography>
            {config.detected && <Badge size="extraSmall" color="highlight" label={t`Detected`} />}
            {config.isErc4626?.error && <ErrorIconButton error={config.isErc4626.error} size="extraSmall" />}
          </Stack>
          {config.type.data === 'rebasing' && (
            <Typography variant="bodyXsRegular" color="textSecondary">
              {t`Balance grows in wallets. The pool counts its real balance.`}
            </Typography>
          )}
        </Stack>
      </Stack>
      <AssetControl token={token} config={config} {...props} />
    </Stack>
    {config.type.data === 'oracle' && <CreatePoolOracleSetup token={token} config={config} {...props} />}
  </Stack>
)

export const CreatePoolTokenOracles = ({ tokens, ...props }: Props & Pick<CreatePoolFormProps, 'tokens'>) => (
  <Stack sx={{ gap: Spacing.xs }}>
    <Typography variant="headingXsBold" color="textSecondary">{t`Token oracles`}</Typography>
    <Divider />
    {tokens.map(
      (token, index) =>
        token?.stableswap && (
          <TokenRow key={token.address} token={token} config={token.stableswap} index={index} {...props} />
        ),
    )}
  </Stack>
)
