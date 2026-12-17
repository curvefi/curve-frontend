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

type Oracle = { address: Address; method: string; unit: string; quote: string; compatible: string[] }
type Suggestion = { type: 'rebasing'; oracle?: never } | { type: 'oracle'; oracle: Oracle }
type TokenField = keyof CreatePoolTokenFields
type TokenEntry = { [K in TokenField]: [K, CreatePoolTokenFields[K]] }[TokenField]

// Pool creation is permissionless. Only suggest reviewed contracts by chain and lowercase address.
const SUGGESTIONS: PartialRecord<Chain, Record<string, Suggestion>> = {
  [Chain.Ethereum]: {
    [COINS_ETHEREUM.steth]: { type: 'rebasing' },
    [COINS_ETHEREUM.wsteth]: {
      type: 'oracle',
      oracle: {
        address: getAddress(COINS_ETHEREUM.wsteth),
        method: 'stEthPerToken()',
        unit: 'stETH',
        quote: COINS_ETHEREUM.steth,
        compatible: [COINS_ETHEREUM.steth, COINS_ETHEREUM.weth],
      },
    },
  },
}

export const getAssetSuggestion = (chainId: Chain, tokens: (CreatePoolToken | undefined)[], index: number) => {
  const token = tokens[index]
  if (!token || token.basePool) return

  const suggestion = SUGGESTIONS[chainId]?.[token.address.toLowerCase()]
  const allowed = suggestion?.oracle?.compatible
  if (!allowed || tokens.every((coin, i) => i === index || (coin && allowed.includes(coin.address.toLowerCase())))) {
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
      return [
        [createPoolAssetChoiceField(index), choice],
        [createPoolOracleAddressField(index), values[createPoolOracleAddressField(old)]],
        [createPoolOracleMethodField(index), values[createPoolOracleMethodField(old)]],
        [
          createPoolOracleAcknowledgedField(index),
          values[createPoolOracleAcknowledgedField(old)] &&
            (choice === 'oracle' || !!getAssetSuggestion(chainId, tokens, index)?.oracle),
        ],
      ]
    }),
  )
}
