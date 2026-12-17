import { useId } from 'react'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import MenuList from '@mui/material/MenuList'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { maybe, notFalsy } from '@primitives/objects.utils'
import { SearchField } from '@ui/components/SearchField'
import { Select } from '@ui/components/Select'
import { TabsSwitcher } from '@ui/components/Tabs/TabsSwitcher'
import { TokenLabel } from '@ui/components/TokenLabel'
import { getErrorMessage } from '@ui/features/errors/errors.util'
import { TokenOption as TokenRow } from '@ui/features/select-token/ui/modal/TokenOption'
import { TokenSelectorModal } from '@ui/features/select-token/ui/modal/TokenSelectorModal'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { cleanValue, useFuzzySearch } from '@ui/hooks/useFuzzySearch'
import { useSwitch } from '@ui/hooks/useSwitch'
import { type TabItem, useTabs } from '@ui/hooks/useTabs'
import { t } from '@ui/lib/i18n'
import type { CreatePoolToken, CreatePoolTokenOption, CreatePoolTokenSearchProps } from './types'

const { Spacing } = SizesAndSpaces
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

const TAB_CONTENT = {
  tokens: {
    placeholder: t`Search tokens`,
    helperText: t`Paste a token contract address to add an unlisted token.`,
    emptyMessage: t`No tokens found. Paste a token contract address to look it up.`,
    filterLocally: false,
  },
  lp: {
    placeholder: t`Search tokens`,
    helperText: undefined,
    emptyMessage: t`No LP tokens found.`,
    filterLocally: true,
  },
  metapools: {
    placeholder: t`Search base pools`,
    helperText: t`Pair your token with every token in a base pool.`,
    emptyMessage: t`No base pools found.`,
    filterLocally: true,
  },
} satisfies Record<
  TokenTab,
  { placeholder: string; helperText: string | undefined; emptyMessage: string; filterLocally: boolean }
>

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
  const { filterLocally, emptyMessage } = TAB_CONTENT[category]
  // Regular tokens are searched by the caller, including contract lookups.
  const filteredOptions = useFuzzySearch(
    options ?? EMPTY_OPTIONS,
    filterLocally ? cleanValue(tokenSearch) : '',
    TOKEN_SEARCH_KEYS,
  )

  return (
    <>
      {error && <Alert severity="error">{getErrorMessage(error)}</Alert>}
      {isLoading ? (
        <CircularProgress size={SizesAndSpaces.IconSize.md.desktop} />
      ) : (
        !error && !filteredOptions?.length && <Typography variant="bodySRegular">{emptyMessage}</Typography>
      )}
      <MenuList sx={{ overflowY: 'auto' }}>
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
  const searchId = useId()
  const { tab, tabs, content, onChange } = useTabs({ menu: TOKEN_TABS, params: props })
  const { placeholder, helperText } = TAB_CONTENT[tab.value]

  return (
    <Stack sx={{ gap: Spacing.sm, overflow: 'hidden' }}>
      <Typography
        component="label"
        htmlFor={searchId}
        variant="bodySRegular"
      >{t`Token symbol or contract address`}</Typography>
      <SearchField
        data-testid="create-pool-token-search"
        autoFocus
        id={searchId}
        size="small"
        placeholder={placeholder}
        value={props.tokenSearch}
        onSearch={props.onTokenSearch}
        helperText={helperText}
      />
      {tabs.length > 1 && (
        <TabsSwitcher
          value={tab.value}
          onChange={onChange}
          options={tabs}
          size="small"
          testIdPrefix="create-pool-token-tab"
        />
      )}
      {content}
    </Stack>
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
      <TokenSelectorModal isOpen={isOpen} onClose={close} compact>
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
