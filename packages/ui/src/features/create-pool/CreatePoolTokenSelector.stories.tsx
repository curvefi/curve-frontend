import { useState } from 'react'
import { notFalsy } from '@primitives/objects.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { q } from '@ui/features/queries/util'
import { CreatePoolTokenSelector } from './CreatePoolTokenSelector'
import type { CreatePoolTokenOption, CreatePoolTokenSearchProps } from './types'

const tokens: CreatePoolTokenOption[] = [
  { address: '0x6B175474E89094C44Da98b954EedeAC495271d0F', symbol: 'DAI', chain: 'ethereum' },
  { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', symbol: 'USDC', chain: 'ethereum' },
  { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', symbol: 'USDT', chain: 'ethereum' },
]
const basePool = { address: '0xbEbc44782C7dB0a1A60Cb6fe97d0b483032FF1C7', coins: tokens } as const
const lpToken: CreatePoolTokenOption = {
  address: '0x6c3F90f043a72FA612cbac8115EE7e52BDe6E490',
  symbol: '3Crv',
  chain: 'ethereum',
}
const lpTokenOptions = q({ data: [lpToken], isLoading: false, error: null })
const metapoolOptions = q({ data: [{ ...lpToken, basePool }], isLoading: false, error: null })

const Selector = (props: Partial<Pick<CreatePoolTokenSearchProps, 'lpTokenOptions' | 'metapoolOptions'>>) => {
  const [search, setSearch] = useState('')
  const [selectedToken, setSelectedToken] = useState<CreatePoolTokenOption>()
  return (
    <CreatePoolTokenSelector
      {...props}
      blockchainId="ethereum"
      selectedToken={selectedToken}
      excluded={notFalsy(selectedToken)}
      disabled={false}
      onToken={setSelectedToken}
      tokenSearch={search}
      onTokenSearch={setSearch}
      tokenOptions={q({
        data: tokens.filter(token =>
          [token.symbol, token.address].some(value => value?.toLowerCase().includes(search.toLowerCase())),
        ),
        isLoading: false,
        error: null,
      })}
    />
  )
}

const meta = {
  title: 'DEX/Create Pool/TokenSelector',
  component: Selector,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Selector>

export default meta
type Story = StoryObj<typeof meta>

export const TokensOnly: Story = {}
export const WithPools: Story = { args: { lpTokenOptions, metapoolOptions } }
export const LoadingPools: Story = {
  args: {
    lpTokenOptions: q({ data: undefined, isLoading: true, error: null }),
    metapoolOptions: q({ data: undefined, isLoading: true, error: null }),
  },
}
export const EmptyPools: Story = {
  args: {
    lpTokenOptions: q({ data: [], isLoading: false, error: null }),
    metapoolOptions: q({ data: [], isLoading: false, error: null }),
  },
}
export const UnavailablePools: Story = {
  args: {
    lpTokenOptions: q({ data: undefined, isLoading: false, error: new Error('Unavailable') }),
    metapoolOptions: q({ data: undefined, isLoading: false, error: new Error('Unavailable') }),
  },
}
