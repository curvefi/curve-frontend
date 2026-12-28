import { getAddress } from 'viem'
import { COINS_ETHEREUM } from '@curvefi/api/lib/constants/coins/ethereum'
import { type Address, isAddressEqual } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import { fromEntries, type PartialRecord, range } from '@primitives/objects.utils'
import {
  createPoolAssetChoiceField,
  createPoolOracleAcknowledgedField,
  createPoolOracleAddressField,
  createPoolOracleMethodField,
  getCreatePoolTokens,
} from '@ui/features/create-pool/create-pool.utils'
import type { CreatePoolInputs, CreatePoolToken, CreatePoolTokenFields } from '@ui/features/create-pool/types'

type Oracle = { address: Address; method: string; unit: string; quote: Address; compatible: Address[] }
type AssetSuggestion = { type: 'rebasing'; oracle?: never } | { type: 'oracle'; oracle: Oracle }
type TokenEntry = { [K in keyof CreatePoolTokenFields]: [K, CreatePoolTokenFields[K]] }[keyof CreatePoolTokenFields]

const { wsteth: WSTETH, steth: STETH, weth: WETH } = COINS_ETHEREUM

/** Pool creation is permissionless. Only suggest asset types for reviewed contracts. **/
const SUGGESTIONS: PartialRecord<Chain, Record<Address, AssetSuggestion>> = {
  [Chain.Ethereum]: {
    [getAddress(STETH)]: { type: 'rebasing' },
    [getAddress(WSTETH)]: {
      type: 'oracle',
      oracle: {
        address: getAddress(WSTETH),
        method: 'stEthPerToken()',
        unit: 'stETH',
        quote: getAddress(STETH),
        compatible: [getAddress(STETH), getAddress(WETH)],
      },
    },
  },
}

export const getAssetSuggestion = (chainId: Chain, tokens: (CreatePoolToken | undefined)[], index: number) => {
  const token = tokens[index]
  if (!token || token.basePool) return
  const suggestion = SUGGESTIONS[chainId]?.[token.address]
  const allowed = suggestion?.oracle?.compatible
  if (!allowed || tokens.every((coin, i) => i === index || (coin && allowed.includes(coin.address)))) {
    return suggestion
  }
}

/** Keep user-entered settings with their coin when slots change. */
export function getAssetUpdates(values: CreatePoolInputs, tokens: (CreatePoolToken | undefined)[], chainId: Chain) {
  const previous = getCreatePoolTokens(values, values.tokenCount)
  return fromEntries(
    range(Math.max(previous.length, tokens.length)).flatMap((index): TokenEntry[] => {
      const old = previous.findIndex(coin => coin && isAddressEqual(coin.address, tokens[index]?.address))
      const choice = values[createPoolAssetChoiceField(old)]
      const oracle = getAssetSuggestion(chainId, tokens, index)?.oracle
      return [
        [createPoolAssetChoiceField(index), choice],
        [createPoolOracleAddressField(index), values[createPoolOracleAddressField(old)] ?? oracle?.address],
        [createPoolOracleMethodField(index), values[createPoolOracleMethodField(old)] ?? oracle?.method],
        [
          createPoolOracleAcknowledgedField(index),
          !!values[createPoolOracleAcknowledgedField(old)] && (choice === 'oracle' || !!oracle),
        ],
      ]
    }),
  )
}
