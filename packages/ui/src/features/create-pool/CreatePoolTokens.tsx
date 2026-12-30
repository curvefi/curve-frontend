import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { ArrowDownIcon } from '@ui/icons/ArrowDownIcon'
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
            {[
              {
                direction: 'up',
                visible: index > 0,
                target: index - 1,
                label: t`Move token ${index + 1} up`,
                rotate: '180deg',
              },
              {
                direction: 'down',
                visible: index < tokens.length - 1,
                target: index + 1,
                label: t`Move token ${index + 1} down`,
                rotate: '0deg',
              },
            ].map(({ direction, visible, target, label, rotate }) => (
              <IconButton
                key={direction}
                type="button"
                size="extraSmall"
                sx={{ visibility: visible && !token?.basePool && !tokens[target]?.basePool ? 'visible' : 'hidden' }}
                aria-label={label}
                data-testid={`create-pool-move-token-${direction}-${index}`}
                disabled={inputsDisabled || (!token && !tokens[target])}
                onClick={() => swapTokens(Math.min(index, target))}
              >
                <ArrowDownIcon sx={{ rotate }} />
              </IconButton>
            ))}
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
