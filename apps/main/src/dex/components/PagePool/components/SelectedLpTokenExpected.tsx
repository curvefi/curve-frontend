import { countBy } from 'lodash'
import { useMemo } from 'react'
import { styled } from 'styled-components'
import type { Amount } from '@/dex/components/PagePool/utils'
import { shortenAddress } from '@evm-ui/utils'
import { Box } from '@legacy-ui/Box'
import { Loader } from '@legacy-ui/Loader'
import { Spacer } from '@legacy-ui/Spacer'
import { TextEllipsis } from '@legacy-ui/TextEllipsis'
import { Chip } from '@legacy-ui/Typography'
import type { Address } from '@primitives/address.utils'
import { formatNumber } from '@primitives/number.utils'
import { TokenIcon } from '@ui/components/TokenIcon'
import { amount } from '@ui/lib/decimal'

export const SelectedLpTokenExpected = ({
  amounts,
  blockchainId,
  loading,
  tokens,
  tokenAddresses,
}: {
  amounts: Amount[]
  blockchainId: string
  loading: boolean
  tokens: string[]
  tokenAddresses: string[]
}) => {
  const tokenCount = useMemo(() => countBy(tokens), [tokens])
  return (
    <Box as="ul" grid gridRowGap={2}>
      {tokenAddresses.map((tokenAddress, idx) => {
        const symbol = tokens[idx]
        const haveSameTokenName = tokenCount[symbol] > 1

        return (
          <Box key={tokenAddress} as="li" flex flexAlignItems="center">
            <StyledTokenIcon
              blockchainId={blockchainId}
              tooltip={symbol}
              token={{ address: tokenAddress as Address }}
              size="lg"
            />{' '}
            {symbol}
            {haveSameTokenName && <Chip>{shortenAddress(tokenAddress)}</Chip>}
            <Spacer />
            {loading ? (
              <Loader skeleton={[90, 20]} />
            ) : (
              <TextEllipsis smMaxWidth="15rem">
                {formatNumber(amount(amounts[idx]?.value || 0), { abbreviate: false })}
              </TextEllipsis>
            )}
          </Box>
        )
      })}
    </Box>
  )
}

const StyledTokenIcon = styled(TokenIcon)`
  margin-right: var(--spacing-1);
`
