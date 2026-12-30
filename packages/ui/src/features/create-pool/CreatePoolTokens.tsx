import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ArrowsHorizontalIcon } from '@ui/icons/ArrowsHorizontalIcon'
import { TrashIcon } from '@ui/icons/TrashIcon'
import { t } from '@ui/lib/i18n'
import { CreatePoolTokenAvailability } from './CreatePoolTokenAvailability'
import { CreatePoolTokenSelector } from './CreatePoolTokenSelector'
import type { CreatePoolTokensProps } from './types'

const { Spacing } = SizesAndSpaces

export const CreatePoolTokens = ({
  tokens,
  blockchainId,
  limits: { tokens: tokenCountRange },
  tokenOptions,
  lpTokenOptions,
  metapoolOptions,
  tokenSearch,
  onTokenSearch,
  setTokens,
  swapTokens,
  inputsDisabled,
  availability,
  network,
  hasQuoteToken,
}: CreatePoolTokensProps & { hasQuoteToken: boolean }) => (
  <Stack sx={{ gap: Spacing.xs }}>
    <Stack sx={{ gap: Spacing.sm }}>
      {tokens.map((token, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key -- Token slots must remain mounted when selections change.
        <Stack key={index} sx={{ gap: Spacing.xs }}>
          {index > 0 && !token?.basePool && !tokens[index - 1]?.basePool && (
            <IconButton
              type="button"
              size="small"
              sx={{ alignSelf: 'center' }}
              aria-label={t`Swap tokens ${index} and ${index + 1}`}
              data-testid={`create-pool-swap-tokens-${index}`}
              disabled={inputsDisabled || (!token && !tokens[index - 1])}
              onClick={() => swapTokens(index - 1)}
            >
              <ArrowsHorizontalIcon sx={{ rotate: '90deg' }} />
            </IconButton>
          )}
          <Typography variant="bodySRegular">
            {index === 0 && hasQuoteToken ? t`Token 1 (quote token)` : `${t`Token`} ${index + 1}`}
          </Typography>
          <Stack direction="row" sx={{ gap: Spacing.sm, alignItems: 'center' }}>
            <CreatePoolTokenSelector
              blockchainId={blockchainId}
              tokenOptions={tokenOptions}
              lpTokenOptions={lpTokenOptions}
              metapoolOptions={metapoolOptions}
              tokenSearch={tokenSearch}
              onTokenSearch={onTokenSearch}
              selectedToken={token}
              excluded={tokens}
              disabled={inputsDisabled}
              onToken={token => setTokens(tokens.map((current, i) => (i === index ? token : current)))}
            />
            {tokens.length > tokenCountRange.min && (
              <IconButton
                size="extraSmall"
                disabled={inputsDisabled}
                onClick={() => setTokens(tokens.filter((_, i) => i !== index))}
              >
                <TrashIcon />
              </IconButton>
            )}
          </Stack>
        </Stack>
      ))}
    </Stack>
    <Button
      data-testid="create-pool-add-token"
      color="ghost"
      size="small"
      sx={{ alignSelf: 'start' }}
      disabled={inputsDisabled || tokens.length >= tokenCountRange.max}
      onClick={() => setTokens([...tokens, undefined])}
    >{t`Add token +`}</Button>
    <CreatePoolTokenAvailability availability={availability} networkName={network.name} tokenCount={tokens.length} />
  </Stack>
)
