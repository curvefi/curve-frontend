import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import MenuList from '@mui/material/MenuList'
import Typography from '@mui/material/Typography'
import { maybe, notFalsy } from '@primitives/objects.utils'
import { Select } from '@ui/components/Select'
import { TokenLabel } from '@ui/components/TokenLabel'
import { getErrorMessage } from '@ui/features/errors/errors.util'
import { TokenListLayout } from '@ui/features/select-token/ui/modal/TokenListLayout'
import { TokenOption as TokenRow } from '@ui/features/select-token/ui/modal/TokenOption'
import { TokenSelectorModal } from '@ui/features/select-token/ui/modal/TokenSelectorModal'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { cleanValue, useFuzzySearch } from '@ui/hooks/useFuzzySearch'
import { useSwitch } from '@ui/hooks/useSwitch'
import { type TabItem, useTabs } from '@ui/hooks/useTabs'
import { t } from '@ui/lib/i18n'
import type { CreatePoolToken, CreatePoolTokenOption, CreatePoolTokenSearchProps } from './types'

type TokenTab = 'tokens' | 'lp' | 'metapools'

const EMPTY_OPTIONS: CreatePoolTokenOption[] = []
const TOKEN_SEARCH_KEYS = [
  'symbol',
  'address',
  'basePool.address',
  {
    name: 'underlyingSymbols',
    getFn: (p: CreatePoolTokenOption) => maybe(p.basePool, b => cleanValue(notFalsy(...b.coins.map(c => c.symbol)))),
  },
  { name: 'underlyingAddresses', getFn: (p: CreatePoolTokenOption) => p.basePool?.coins.map(coin => coin.address) },
]

const EMPTY_MESSAGES = {
  tokens: t`No tokens found.`,
  lp: t`No LP tokens found.`,
  metapools: t`No base pools found.`,
} satisfies Record<TokenTab, string>

type TokenListProps = CreatePoolTokenSearchProps & {
  excluded: (CreatePoolToken | undefined)[]
  onToken: (token: CreatePoolTokenOption) => void
}

const TokenOptionsList = ({
  tokenOptions,
  lpTokenOptions,
  metapoolOptions,
  tokenSearch,
  excluded,
  onToken,
  category,
}: TokenListProps & { category: TokenTab }) => {
  const query = { tokens: tokenOptions, lp: lpTokenOptions, metapools: metapoolOptions }[category]
  const { data: options, error, isLoading } = query ?? tokenOptions
  // Regular tokens are searched by the caller, including contract lookups.
  const filteredOptions = useFuzzySearch(
    options ?? EMPTY_OPTIONS,
    category === 'tokens' ? '' : cleanValue(tokenSearch),
    TOKEN_SEARCH_KEYS,
  )

  return (
    <>
      {error && <Alert severity="error">{getErrorMessage(error)}</Alert>}
      {isLoading ? (
        <CircularProgress size={SizesAndSpaces.IconSize.md.desktop} />
      ) : (
        !error && !filteredOptions?.length && <Typography variant="bodySRegular">{EMPTY_MESSAGES[category]}</Typography>
      )}
      <MenuList variant="menu" sx={{ paddingBlock: 0 }}>
        {filteredOptions?.map(option => (
          <TokenRow
            key={option.address}
            {...option}
            description={option.basePool?.coins.map(coin => coin.symbol ?? coin.address).join(' · ')}
            disabled={excluded.some(token => token?.address === option.address)}
            disabledReason={t`it is already selected`}
            onToken={() => onToken(option)}
          />
        ))}
      </MenuList>
    </>
  )
}

const TOKEN_TABS: TabItem<TokenTab, TokenListProps>[] = [
  { value: 'tokens', label: t`Tokens`, component: props => <TokenOptionsList {...props} category="tokens" /> },
  {
    value: 'lp',
    label: t`LP tokens`,
    visible: ({ lpTokenOptions }) => !!lpTokenOptions,
    component: props => <TokenOptionsList {...props} category="lp" />,
  },
  {
    value: 'metapools',
    label: t`Metapools`,
    visible: ({ metapoolOptions }) => !!metapoolOptions,
    component: props => <TokenOptionsList {...props} category="metapools" />,
  },
]

const TokenList = (props: TokenListProps) => {
  const { tab, tabs, content, onChange } = useTabs({ menu: TOKEN_TABS, params: props })
  const isMetapools = tab.value === 'metapools'

  return (
    <TokenListLayout
      search={{
        testId: 'create-pool-token-search',
        placeholder: isMetapools ? t`Search base pools` : undefined,
        value: props.tokenSearch,
        onSearch: props.onTokenSearch,
      }}
      tabs={{ value: tab.value, onChange, options: tabs, testIdPrefix: 'create-pool-token-tab' }}
    >
      {isMetapools && (
        <Typography variant="bodySRegular" color="textSecondary">
          {t`Pair your token with every token in a base pool.`}
        </Typography>
      )}
      {content}
    </TokenListLayout>
  )
}

export const CreatePoolTokenSelector = ({
  blockchainId,
  tokenOptions,
  lpTokenOptions,
  metapoolOptions,
  tokenSearch,
  onTokenSearch,
  selectedToken,
  excluded,
  onToken,
  disabled,
}: CreatePoolTokenSearchProps & {
  blockchainId: string
  selectedToken: CreatePoolToken | undefined
  excluded: (CreatePoolToken | undefined)[]
  onToken: (token: CreatePoolTokenOption) => void
  disabled: boolean
}) => {
  const [isOpen, open, close] = useSwitch(false)
  return (
    <>
      <Select
        data-testid="create-pool-token-select"
        fullWidth
        size="small"
        value=""
        open={false}
        displayEmpty
        disabled={disabled}
        onOpen={() => {
          if (disabled) return // MUI can still call onOpen from keyboard events while disabled.
          onTokenSearch('')
          open()
        }}
        renderValue={() =>
          selectedToken ? (
            <TokenLabel
              blockchainId={blockchainId}
              token={selectedToken}
              label={selectedToken.symbol}
              size="md"
              noWrap
            />
          ) : (
            t`Select token`
          )
        }
      />
      <TokenSelectorModal isOpen={isOpen} onClose={close} compact={false}>
        <TokenList
          tokenOptions={tokenOptions}
          lpTokenOptions={lpTokenOptions}
          metapoolOptions={metapoolOptions}
          tokenSearch={tokenSearch}
          onTokenSearch={onTokenSearch}
          excluded={excluded}
          onToken={token => {
            onToken(token)
            close()
          }}
        />
      </TokenSelectorModal>
    </>
  )
}
