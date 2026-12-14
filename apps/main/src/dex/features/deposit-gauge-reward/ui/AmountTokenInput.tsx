import { useCallback, useEffect, useMemo } from 'react'
import { isAddressEqual, zeroAddress } from 'viem'
import { useConnection } from 'wagmi'
import { useGaugeRewardsDistributors } from '@/dex/entities/gauge/model/gauge.query'
import type { DepositRewardCalculatedValues, DepositRewardFormValues } from '@/dex/features/deposit-gauge-reward/types'
import { getToken, useTokens } from '@/dex/queries/tokens.query'
import { ChainId, type NetworkEnum } from '@/dex/types/main.types'
import { TokenList } from '@evm-ui/features/select-token/ui/modal/TokenList'
import { useTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import type { UserPoolParams } from '@evm-ui/queries/query-types'
import { useTokenUsdRates } from '@evm-ui/queries/token-usd-rate.query'
import { shortenAddress } from '@evm-ui/utils'
import type { Address } from '@primitives/address.utils'
import type { Decimal } from '@primitives/decimal.utils'
import { maybe, maybes, recordEntries } from '@primitives/objects.utils'
import { FormTokenInput } from '@ui/features/forms/controls/LargeTokenInput/FormTokenInput'
import type { ValidatedForm } from '@ui/features/forms/useFormValidation'
import type { QueryProp } from '@ui/features/queries/util'
import { type TokenOption } from '@ui/features/select-token/types'
import { TokenSelector } from '@ui/features/select-token/ui/TokenSelector'
import { useSwitch } from '@ui/hooks/useSwitch'
import { decimal, decimalMultiply } from '@ui/lib/decimal'
import { t } from '@ui/lib/i18n'

export const AmountTokenInput = ({
  form,
  chainId,
  poolAddress,
  blockchainId,
  max,
  disabled,
}: {
  form: ValidatedForm<DepositRewardFormValues, UserPoolParams, DepositRewardCalculatedValues>
  chainId: ChainId
  poolAddress: Address
  blockchainId: NetworkEnum
  max: QueryProp<Decimal> & { fieldName: keyof DepositRewardCalculatedValues }
  disabled: boolean
}) => {
  const { update: updateForm, values } = form
  const { rewardTokenId, amount } = values

  const [isOpen, openModal, closeModal] = useSwitch()

  const { address: userAddress } = useConnection()
  const { data: tokens } = useTokens({ chainId })

  const { data: rewardDistributors, isPending: isPendingRewardDistributors } = useGaugeRewardsDistributors({
    chainId,
    poolAddress,
    userAddress,
  })

  const filteredTokens = useMemo<TokenOption[]>(() => {
    if (isPendingRewardDistributors || !rewardDistributors || !userAddress) return []

    const activeRewardTokens = recordEntries(rewardDistributors)
      .filter(([_, distributor]) => isAddressEqual(distributor, userAddress))
      .map(([tokenId]) => tokenId)

    return activeRewardTokens.map(address => ({
      chain: blockchainId,
      address,
      symbol: getToken(tokens, address)?.symbol ?? shortenAddress(address),
    }))
  }, [isPendingRewardDistributors, rewardDistributors, userAddress, tokens, blockchainId])

  useEffect(() => {
    if (
      filteredTokens.length &&
      (!rewardTokenId || !filteredTokens.some(token => isAddressEqual(token.address, rewardTokenId)))
    ) {
      updateForm({ rewardTokenId: filteredTokens[0].address }, { mode: 'automatic' })
    }
  }, [filteredTokens, rewardTokenId, updateForm])

  const token = filteredTokens.find(x => x.address === rewardTokenId)
  const tokenAddresses = filteredTokens.map(t => t.address).filter(t => !isAddressEqual(t, zeroAddress))

  const tokenPrices = useTokenUsdRates({ chainId, tokenAddresses })
  const tokenBalances = useTokenBalances({ chainId, userAddress, tokenAddresses })

  const tokenUsdRate = maybe(rewardTokenId, id => tokenPrices[id])

  const onChangeToken = useCallback(
    (value: TokenOption) => {
      if (rewardTokenId && isAddressEqual(value.address, rewardTokenId)) return
      updateForm({ rewardTokenId: value.address }, { mode: 'immediate' })
    },
    [rewardTokenId, updateForm],
  )

  return (
    <FormTokenInput
      form={form}
      name="amount"
      relatedFields={['rewardTokenId', max.fieldName]}
      label={t`Amount to deposit`}
      onBalance={useCallback(amount => updateForm({ amount }), [updateForm])}
      walletBalance={
        userAddress && { symbol: token?.symbol, balance: max, usdRate: tokenUsdRate, disabled, buttonTestId: 'max' }
      }
      max={{ balance: max }}
      inputBalanceUsd={maybes([amount, decimal(tokenUsdRate?.data)], decimalMultiply)}
      disabled={disabled}
      testId="deposit-amount"
      tokenSelector={
        token && (
          <TokenSelector
            selectedToken={token}
            disabled={disabled}
            isOpen={!!isOpen}
            onOpen={openModal}
            onClose={closeModal}
          >
            <TokenList
              tokens={filteredTokens}
              balances={tokenBalances}
              tokenPrices={tokenPrices}
              onToken={onChangeToken}
            />
          </TokenSelector>
        )
      }
    />
  )
}
