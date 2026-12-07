import { CRVUSD_ADDRESS, MAINNET_CRV_ADDRESS } from '@evm-ui/utils'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Token } from '@primitives/address.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MarketIcon, type MarketIconSize } from '@ui/components/MarketIcon'
import type { IconToken } from '@ui/components/TokenIcon'
import { q } from '@ui/features/queries/util'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'

const { Spacing } = SizesAndSpaces

const SIZE_OPTIONS = ['xl', 'xxl', '3xl', '4xl'] as const satisfies MarketIconSize[]

const CRVUSD = { symbol: 'crvUSD', address: CRVUSD_ADDRESS } satisfies Token
const CRV = { symbol: 'CRV', address: MAINNET_CRV_ADDRESS } satisfies Token
const WETH = { symbol: 'WETH', address: '0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2' } satisfies Token

const COINS = [
  { symbol: 'USDT', address: '0xdac17f958d2ee523a2206206994597c13d831ec7' },
  { symbol: 'WBTC', address: '0x2260fac5e5542a773aa44fbcfedf7c193bc2c599' },
  WETH,
  { symbol: 'USDC', address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' },
  { symbol: 'DAI', address: '0x6b175474e89094c44da98b954eedeac495271d0f' },
  { symbol: 'FRAX', address: '0x853d955aCEf822Db058eb8505911ED77F175b99e' },
] satisfies Token[]

const REUSDSFRX = {
  symbol: 'reusdsfrx',
  address: '0xed785Af60bEd688baa8990cD5c4166221599A441',
  lpCoins: [
    { symbol: 'reUSD', address: '0x57aB1E0003F623289CD798B1824Be09a793e4Bec' },
    { symbol: 'sfrxUSD', address: '0xcf62F905562626CfcDD2261162a51fd02Fc9c5b6' },
  ],
} satisfies IconToken

const lpToken = (count: number) =>
  ({
    symbol: `LP${count}`,
    address: `0x${count.toString().padStart(40, '0')}`,
    lpCoins: COINS.slice(0, count),
  }) satisfies IconToken

const CASES = [
  { label: 'Token / token', collateralToken: CRV, borrowToken: CRVUSD },
  { label: 'Token / token', collateralToken: CRVUSD, borrowToken: WETH },
  { label: 'LP (2) / token', collateralToken: REUSDSFRX, borrowToken: CRVUSD },
  { label: 'LP (3) / token', collateralToken: lpToken(3), borrowToken: CRVUSD },
  { label: 'Token / LP (2)', collateralToken: CRVUSD, borrowToken: REUSDSFRX },
  { label: 'LP (3) / LP (2)', collateralToken: lpToken(3), borrowToken: REUSDSFRX },
  { label: 'LP (4) / token', collateralToken: lpToken(4), borrowToken: CRVUSD },
  { label: 'LP (6) / token', collateralToken: lpToken(6), borrowToken: CRVUSD },
  { label: 'Token / LP (5)', collateralToken: CRVUSD, borrowToken: lpToken(5) },
  { label: 'LP (6) / LP (5)', collateralToken: lpToken(6), borrowToken: lpToken(5) },
] satisfies { label: string; collateralToken: IconToken; borrowToken: IconToken }[]

const meta = {
  title: 'UI/Components/MarketIcon',
  component: MarketIcon,
  argTypes: {
    blockchainId: { control: 'text', description: 'Network the tokens are on' },
    collateralToken: { control: 'object', description: 'Collateral token, shown in the left pill' },
    borrowToken: { control: 'object', description: 'Borrow token, shown in the right pill' },
    size: { control: 'select', options: SIZE_OPTIONS, description: 'Responsive size of the complete icon' },
  },
  args: { blockchainId: 'ethereum', collateralToken: CRV, borrowToken: CRVUSD, size: 'xl' },
  parameters: {
    docs: {
      description: {
        component:
          'MarketIcon shows a lending market as two joined pills: the collateral token on the left and the borrow token on the right. An LP token shows its coins inside its pill, laid out like TokenIcons.',
      },
    },
  },
} satisfies Meta<typeof MarketIcon>

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const TokenCombinations: Story = {
  render: args => (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: Spacing.xl }}>
      {CASES.map(({ label, collateralToken, borrowToken }) => (
        <Stack key={`${label}-${collateralToken.symbol}`} sx={{ alignItems: 'center', gap: Spacing.md }}>
          <Typography variant="headingXsMedium">{label}</Typography>
          <MarketIcon {...args} collateralToken={collateralToken} borrowToken={borrowToken} />
        </Stack>
      ))}
    </Stack>
  ),
  parameters: {
    controls: { exclude: ['collateralToken', 'borrowToken'] },
    docs: { description: { story: 'Single tokens and LP tokens with 2, 3, 4 and 6 coins on either side.' } },
  },
}

export const AllSizes: Story = {
  args: { collateralToken: lpToken(5), borrowToken: REUSDSFRX },
  render: args => (
    <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'end', gap: Spacing.xl }}>
      {SIZE_OPTIONS.map(size => (
        <Stack key={size} sx={{ alignItems: 'center', gap: Spacing.md }}>
          <Typography variant="headingXsMedium">{size}</Typography>
          <MarketIcon {...args} size={size} />
        </Stack>
      ))}
    </Stack>
  ),
  parameters: { controls: { exclude: ['size'] }, docs: { description: { story: 'Every supported icon size.' } } },
}

export const LoadingLpCoins: Story = {
  args: { collateralToken: { ...REUSDSFRX, lpCoins: q({ data: undefined, isLoading: true, error: null }) } },
  parameters: { docs: { description: { story: 'A skeleton in the pill while the coins of an LP token load.' } } },
}

export const WithFallback: Story = {
  args: { collateralToken: { symbol: 'UNKNOWN', address: '0x0' } },
  parameters: { docs: { description: { story: 'A token without an image shows the fallback icon in its pill.' } } },
}

export default meta
