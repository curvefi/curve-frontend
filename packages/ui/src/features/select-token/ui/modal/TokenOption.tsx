import { useRef } from 'react'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { Decimal } from '@primitives/decimal.utils'
import { formatNumber } from '@primitives/number.utils'
import { notFalsy } from '@primitives/objects.utils'
import { shortenString } from '@primitives/string.utils'
import { InvertOnHover } from '@ui/components/InvertOnHover'
import { TokenIcon } from '@ui/components/TokenIcon'
import { Tooltip } from '@ui/components/Tooltip'
import { type QueryOrValue, toValue } from '@ui/features/queries/util'
import type { TokenOption as Option } from '@ui/features/select-token/types'
import { TRANSITION_FUNCTION } from '@ui/features/themes/design/0_primitives'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { amount } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'

const { IconSize } = SizesAndSpaces

type TokenOptionCallbacks = { onToken: () => void }

type TokenOptionsProps = {
  description?: string
  addressLabel?: string
  balance?: QueryOrValue<Decimal>
  tokenPrice?: QueryOrValue<number>
  disabled?: boolean
  disabledReason?: string
}

export const TokenOption = ({
  chain,
  symbol,
  address,
  lpCoins,
  addressLabel = shortenString(address),
  description,
  balance: balanceProp,
  tokenPrice: tokenPriceProp,
  disabled,
  disabledReason,
  onToken,
}: Option & TokenOptionCallbacks & TokenOptionsProps) => {
  const balance = toValue(balanceProp) // todo: show loading/error states
  const tokenPrice = toValue(tokenPriceProp) // todo: show loading/error states
  const hasBalance = +(balance ?? '0') > 0
  const hasBalanceUsd = hasBalance && (tokenPrice ?? 0) > 0
  const menuItemRef = useRef<HTMLLIElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
  const [primary, secondary, tertiary] = disabled
    ? // eslint-disable-next-line local/no-mutable-array-methods -- Existing violation before creating this rule.
      Array(3).fill('textDisabled')
    : ['textPrimary', 'textSecondary', 'textTertiary']
  return (
    <InvertOnHover hoverRef={menuItemRef}>
      <Tooltip
        title={disabled && notFalsy(t`This token is not available`, disabledReason && t`because of`).join(' ')}
        body={disabledReason}
        placement="top"
      >
        <MenuItem
          ref={menuItemRef}
          data-testid={`token-option-${address.toLowerCase()}`}
          // disabled={disabled} breaks `cursor: 'not-allowed'`
          onClick={disabled ? undefined : onToken}
          tabIndex={0}
          sx={{
            minHeight: IconSize.xxl,
            '&': { transition: `background-color ${TRANSITION_FUNCTION}` },
            ...(disabled && { cursor: 'not-allowed' }),
          }}
        >
          <TokenIcon
            blockchainId={chain}
            token={{ address, lpCoins }}
            size="xl"
            sx={{ ...(disabled && { filter: 'saturate(0)' }) }}
          />

          <Stack sx={{ flexGrow: 1, overflow: 'hidden' }}>
            {/* eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule. */}
            <Typography variant="bodyMBold" color={primary} sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {symbol}
            </Typography>

            {description && (
              <Typography variant="bodyXsRegular" color="textSecondary" noWrap>
                {description}
              </Typography>
            )}

            {hasBalance && (
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
              <Typography variant="bodyXsRegular" color={tertiary}>
                {addressLabel}
              </Typography>
            )}
          </Stack>

          <Stack direction="column" sx={{ alignItems: 'end' }}>
            {hasBalance && (
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
              <Typography variant="bodyMBold" color={primary}>
                {formatNumber(amount(toValue(balance)), 'token.balance')}
              </Typography>
            )}

            {hasBalanceUsd && (
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
              <Typography variant="bodyXsRegular" color={secondary}>
                {formatNumber(tokenPrice! * +balance!, 'usd.amount')}
              </Typography>
            )}

            {!hasBalance && (
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Existing violation before enabling this rule.
              <Typography variant="bodyXsRegular" color={tertiary}>
                {addressLabel}
              </Typography>
            )}
          </Stack>
        </MenuItem>
      </Tooltip>
    </InvertOnHover>
  )
}
