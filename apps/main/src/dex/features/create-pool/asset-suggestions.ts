import { STETH_ADDRESS, WETH_ADDRESS } from '@evm-ui/utils/address'
import type { Address } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import { fromEntries, objectKeys, type PartialRecord, range, recordValues } from '@primitives/objects.utils'
import {
  createPoolAssetChoiceField,
  createPoolOracleAcknowledgedField,
  createPoolOracleAddressField,
  createPoolOracleMethodField,
  getCreatePoolTokens,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs, CreatePoolToken, CreatePoolTokenFields } from '@ui/features/create-pool/types'

type Oracle = {
  address: Address
  method: string
  unit: string
  quoteAddress?: Address
  compatible: ReadonlySet<Address>
  approved: boolean
}

type AssetSuggestion =
  | { type: 'standard'; locked: boolean; oracle?: never }
  | { type: 'rebasing'; oracle?: never }
  | { type: 'oracle'; oracle: Oracle }

type TokenEntry = { [K in keyof CreatePoolTokenFields]: [K, CreatePoolTokenFields[K]] }[keyof CreatePoolTokenFields]

const standard = { type: 'standard', locked: true } as const
const editableStandard = { type: 'standard', locked: false } as const
const rebasing = { type: 'rebasing' } as const
const oracle = (oracle: Oracle): AssetSuggestion => ({ type: 'oracle', oracle })

const EETH = '0x35fA164735182de50811E8e2E824cFb9B6118ac2'
const RUSDY = '0xaf37c1167910ebC994e266949387d2c7C326b879'

const ethStandard = {
  [WETH_ADDRESS]: standard,
  '0x64351fC9810aDAd17A690E4e1717Df5e7e085160': standard, // msETH
  '0x5E8422345238F34275888049021821E8E08CAa1f': standard, // frxETH
  '0x856c4Efb76C1D1AE02e20CEB03A2A6a08b0b8dC3': standard, // OETH
} satisfies Record<Address, AssetSuggestion>

const usdStandard = {
  '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48': standard, // USDC
  '0xdAC17F958D2ee523a2206206994597C13D831ec7': standard, // USDT
  '0x6c3ea9036406852006290770BEdFcAbA0e23A0e8': standard, // PYUSD
  '0xf939E0A03FB07F59A73314E73794Be0E57ac1b4E': standard, // crvUSD
  '0xdC035D45d973E3EC169d2276DDab16f1e407384F': standard, // USDS
  '0x6B175474E89094C44Da98b954EedeAC495271d0F': standard, // DAI
  '0x8292Bb45bf1Ee4d140127049757C2E0fF06317eD': standard, // RLUSD
  '0xCAcd6fd266aF91b8AeD52aCCc382b4e165586E29': standard, // frxUSD
  '0x085780639CC2cACd35E474e71f4d000e2405d8f6': standard, // fxUSD
  '0xe343167631d89B6Ffc58B88d6b7fB0228795491D': standard, // USDG
  '0x4c9EDD5852cd905f086C759E8383e09bff1E68B3': standard, // USDe
  '0xC139190F447e929f090Edeb554D95AbB8b18aC1C': standard, // USDtb
  '0x853d955aCEf822Db058eb8505911ED77F175b99e': standard, // FRAX
  '0xab5eB14c09D416F0aC63661E57EDB7AEcDb9BEfA': standard, // msUSD
  '0x865377367054516e17014CcdED1e7d814EDC9ce4': standard, // DOLA
  '0x57aB1E0003F623289CD798B1824Be09a793e4Bec': standard, // reUSD (Resupply)
  '0x40D16FC0246aD3160Ccc09B8D0D3A2cD28aE6C2f': standard, // GHO
  '0x8d0D000Ee44948FC98c9B98A4FA4921476f08B0d': standard, // USD1
  '0x6440f144b7e50D6a8439336510312d2F54beB01D': standard, // BOLD
  '0x5f98805A4E8be255a32880FDeC7F6728C6568bA0': standard, // LUSD
  '0x2A8e1E676Ec238d8A992307B495b45B3fEAa5e86': standard, // OUSD
} satisfies Record<Address, AssetSuggestion>

const ethOracleTokens = {
  wstETH: '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0',
  weETH: '0xCd5fE23C85820F7B72D0926FC9b05b43E359b7ee',
  rETH: '0xae78736Cd615f374D3085123A210448E74Fc6393',
  ETHPlus: '0xE72B141DF173b999AE7c1aDcbF60Cc9833Ce56a8',
  osETH: '0xf1C9acDc66974dFB6dEcB12aA385b9cD01190E38',
  ETHx: '0xA35b1B31Ce002FBF2058D22F30f95D405200A15b',
  rswETH: '0xFAe103DC9cf190eD75350761e95403b7b8aFa6c0',
  uniETH: '0xF1376bceF0f78459C0Ed0ba5ddce976F1ddF51F4',
  ezETH: '0xbf5495Efe5DB9ce00f80364C8B423567e58d2110',
  rsETH: '0xA1290d69c65A6Fe4DF752f95823fae25cB99e5A7',
} satisfies Record<string, Address>

const usdOracleTokens = {
  reUSD: '0x5086bf358635B81D8C47C66d1C8b9E567Db70c72', // Re
  savUSD: '0xb8D89678E75a973E74698c976716308abB8a46A4',
  DUSD: '0x1e33E98aF620F1D563fcD3cfd3C75acE841204ef',
} satisfies Record<string, Address>

const ethQuote = {
  unit: 'ETH',
  quoteAddress: WETH_ADDRESS,
  compatible: new Set<Address>([
    ...objectKeys(ethStandard),
    ...recordValues(ethOracleTokens),
    STETH_ADDRESS,
    EETH,
    '0xD9A442856C234a39a81a089C06451EBAa4306a72', // pufETH
    '0xac3E018457B222d93114458476f3E3416Abbe38F', // sfrxETH
  ]),
}

const usdQuote = {
  unit: 'USD',
  compatible: new Set<Address>([
    ...objectKeys(usdStandard),
    ...recordValues(usdOracleTokens),
    RUSDY,
    '0xa3931d71877C0E7a3148CB7Eb4463524FEc27fbD', // sUSDS
    '0x9D39A5DE30e57443BfF2A8307A4256c8797A3497', // sUSDe
    '0x83F20F44975D03b1b09e64809B757c47f942BEeA', // sDAI
    '0xb45ad160634c528Cc3D2926d9807104FA3157305', // sDOLA
    '0x0655977FEb2f289A4aB78af67BAB0d17aAb84367', // scrvUSD
    '0xcf62F905562626CfcDD2261162a51fd02Fc9c5b6', // sfrxUSD
  ]),
} as const

const BASE_WETH = '0x4200000000000000000000000000000000000006'
const BASE_CRVUSD = '0x417Ac0e078398C154EdFadD9Ef675d30Be60Af93'
const BASE_USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
const SUPER_OETH = '0xDBFeFD2e8460a6Ee4955A68582F85708BAEA60A3'
const GNOSIS_WETH = '0x6A023CCd1ff6F2045C3309768eAd9E68F978f6e1'
const FRAXTAL_FRXETH = '0xFC00000000000000000000000000000000000006'
const FRAXTAL_FRXUSD = '0xFc00000000000000000000000000000000000001'

/** Presets identify compatible deployments. Approval applies to the specific oracle and method. */
const SUGGESTIONS: PartialRecord<Chain, Record<Address, AssetSuggestion>> = {
  [Chain.Ethereum]: {
    ...ethStandard,
    ...usdStandard,
    '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599': standard, // WBTC
    '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf': standard, // cbBTC
    '0x18084fbA666a33d37592fA2633fD49a74DD93a88': standard, // tBTC
    '0xD533a949740bb3306d119CC777fa900bA034cd52': standard, // CRV
    '0x4e3FBD56CD56c3e72c1403e103b45Db9da5B9D2B': standard, // CVX

    // TODO: Suggest Vault for nested vaults when the pool uses their direct underlying as its quote.
    '0xD11c452fc99cF405034ee446803b6F6c1F6d5ED8': editableStandard, // tETH
    '0x8c9532a60E0E7C6BbD2B2c1303F63aCE1c3E9811': editableStandard, // pzETH
    '0x7743e50F534a7f9F1791DdE7dCD89F7783Eefc39': editableStandard, // fxSAVE
    '0x633821B8e003344e5223509277F2084EA809A452': editableStandard, // jrDOLA
    '0x6f80a22a57C7F0257094eA8D426AF3F747defbC7': editableStandard, // jrDOLA v2

    [STETH_ADDRESS]: rebasing,
    [EETH]: rebasing,
    [RUSDY]: rebasing,
    '0xb8b295df2cd735b15BE5Eb419517Aa626fc43cD5': rebasing, // stLINK
    [ethOracleTokens.wstETH]: oracle({
      ...ethQuote,
      unit: 'stETH',
      quoteAddress: STETH_ADDRESS,
      address: ethOracleTokens.wstETH,
      method: 'stEthPerToken()',
      approved: false,
    }),
    [ethOracleTokens.weETH]: oracle({
      ...ethQuote,
      address: ethOracleTokens.weETH,
      method: 'getRate()',
      approved: false,
    }),
    [ethOracleTokens.rETH]: oracle({
      ...ethQuote,
      address: ethOracleTokens.rETH,
      method: 'getExchangeRate()',
      approved: false,
    }),
    [ethOracleTokens.ETHPlus]: oracle({
      ...ethQuote,
      address: '0x0cAA3EB22Aa22eFB7886308942870ba81aaa05C6',
      method: 'exchangeRate()',
      approved: false,
    }),
    [ethOracleTokens.osETH]: oracle({
      ...ethQuote,
      address: '0x8023518b2192FB5384DAdc596765B3dD1cdFe471',
      method: 'getRate()',
      approved: false,
    }),
    [ethOracleTokens.ETHx]: oracle({
      ...ethQuote,
      address: '0xcf5EA1b38380f6aF39068375516Daf40Ed70D299',
      method: 'getExchangeRate()',
      approved: false,
    }),
    [ethOracleTokens.rswETH]: oracle({
      ...ethQuote,
      address: ethOracleTokens.rswETH,
      method: 'getRate()',
      approved: false,
    }),
    [ethOracleTokens.uniETH]: oracle({
      ...ethQuote,
      address: '0x4beFa2aA9c305238AA3E0b5D17eB20C045269E9d',
      method: 'exchangeRatio()',
      approved: false,
    }),
    [ethOracleTokens.ezETH]: oracle({
      ...ethQuote,
      address: '0x387dBc0fB00b26fb085aa658527D5BE98302c84C',
      method: 'getRate()',
      approved: false,
    }),
    [ethOracleTokens.rsETH]: oracle({
      ...ethQuote,
      address: '0x349A73444b1a310BAe67ef67973022020d70020d',
      method: 'rsETHPrice()',
      approved: false,
    }),
    [usdOracleTokens.reUSD]: oracle({
      ...usdQuote,
      address: '0x84d4eaeb10f9E57b67622f667C6c13E22fA4b2B6',
      method: 'getCurrentNAV()',
      approved: false,
    }),
    [usdOracleTokens.savUSD]: oracle({
      ...usdQuote,
      address: '0x9fBb7D07ae32B3F75c2a5805C2153243A2532589',
      method: 'latestAnswer()',
      approved: false,
    }),
    [usdOracleTokens.DUSD]: oracle({
      ...usdQuote,
      address: '0xFFCBc7A7eEF2796C277095C66067aC749f4cA078',
      method: 'getSharePrice()',
      approved: false,
    }),
  },
  [Chain.Arbitrum]: {
    '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9': standard, // USDT0
    '0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8': standard, // USDC.e
    '0xaf88d065e77c8cC2239327C5EDb3A432268e5831': standard, // USDC
    '0x498Bf2B1e120FeD3ad3D42EA2165E9b73f99C1e5': standard, // crvUSD
  },
  [Chain.Polygon]: {
    '0xc2132D05D31c914a87C6611C10748AEb04B58e8F': standard, // USDT0
  },
  [Chain.Optimism]: {
    '0x94b008aA00579c1307B0EF2c499aD98a8ce58e58': standard, // USDT
  },
  [Chain.Base]: {
    [BASE_CRVUSD]: standard,
    [BASE_USDC]: standard,
    [BASE_WETH]: standard,
    [SUPER_OETH]: standard,
    '0x2Ae3F1Ec7F1F5012CFEab0185bfc7aa3cf0DEc22': oracle({
      // cbETH
      address: '0x868a501e68F3D1E89CfC0D22F6b22E8dabce5F04',
      method: 'latestAnswer()',
      unit: 'ETH',
      quoteAddress: BASE_WETH,
      compatible: new Set([BASE_WETH, SUPER_OETH]),
      approved: false,
    }),
    '0x646A737B9B6024e49f5908762B3fF73e65B5160c': oracle({
      // scrvUSD
      address: '0x3d8EADb739D1Ef95dd53D718e4810721837c69c1',
      method: 'pricePerShare()',
      unit: 'crvUSD',
      quoteAddress: BASE_CRVUSD,
      compatible: new Set([BASE_CRVUSD, BASE_USDC]),
      approved: false,
    }),
  },
  [Chain.Gnosis]: {
    '0x6C76971f98945AE98dD7d4DFcA8711ebea946eA6': oracle({
      // wstETH
      address: '0x09f9611FE9d24c6A518f656E925e3628A2ECDE3b',
      method: 'getRate()',
      unit: 'ETH',
      quoteAddress: GNOSIS_WETH,
      compatible: new Set([GNOSIS_WETH]),
      approved: false,
    }),
  },
  [Chain.Fraxtal]: {
    '0xfc00000000000000000000000000000000000008': oracle({
      // sfrxUSD
      address: '0xBFc4D34Db83553725eC6c768da71D2D9c1456B55',
      method: 'pricePerShare()',
      unit: 'frxUSD',
      quoteAddress: FRAXTAL_FRXUSD,
      compatible: new Set([FRAXTAL_FRXUSD, '0x788D96f655735f52c676A133f4dFC53cEC614d4A']), // dUSD
      approved: false,
    }),
    '0xFC00000000000000000000000000000000000005': oracle({
      // sfrxETH
      address: '0x2ec5D1C13fEF1C7029eE329a1D31B2180c9b3707',
      method: 'pricePerShare()',
      unit: 'frxETH',
      quoteAddress: FRAXTAL_FRXETH,
      compatible: new Set([FRAXTAL_FRXETH]),
      approved: false,
    }),
  },
}

export const getAssetSuggestion = (chainId: Chain, tokens: (CreatePoolToken | undefined)[], index: number) => {
  const token = tokens[index]
  if (!token || token.basePool) return
  const suggestion = SUGGESTIONS[chainId]?.[token.address]
  const allowed = suggestion?.oracle?.compatible
  if (!allowed || tokens.every((coin, i) => i === index || (coin && allowed.has(coin.address)))) {
    return suggestion
  }
}

/** Keep user-entered settings with their coin when slots change. */
export function getAssetUpdates(values: CreatePoolInputs, tokens: (CreatePoolToken | undefined)[], chainId: Chain) {
  const previous = getCreatePoolTokens(values, values.tokenCount)
  return fromEntries(
    range(Math.max(previous.length, tokens.length)).flatMap((index): TokenEntry[] => {
      const old = previous.findIndex(coin => coin && coin.address === tokens[index]?.address)
      const choice = values[createPoolAssetChoiceField(old)]
      const oracle = getAssetSuggestion(chainId, tokens, index)?.oracle
      return [
        [createPoolAssetChoiceField(index), choice],
        // Without an explicit choice, use the new pair's preset so an incompatible oracle is cleared.
        [createPoolOracleAddressField(index), (choice && values[createPoolOracleAddressField(old)]) ?? oracle?.address],
        [createPoolOracleMethodField(index), (choice && values[createPoolOracleMethodField(old)]) ?? oracle?.method],
        [
          createPoolOracleAcknowledgedField(index),
          values[createPoolOracleAcknowledgedField(old)] && (choice === 'oracle' || !!oracle),
        ],
      ]
    }),
  )
}
