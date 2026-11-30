import { BigNumber } from 'bignumber.js'
import lodash, { countBy } from 'lodash'
import { useCallback, useMemo } from 'react'
import { useConnection } from 'wagmi'
import { FieldToken } from '@/dex/components/PagePool/components/FieldToken'
import type { FormValues, LoadMaxAmount } from '@/dex/components/PagePool/Deposit/types'
import { FieldsWrapper } from '@/dex/components/PagePool/styles'
import { usePoolContext } from '@/dex/features/pool-context'
import { getTokens, hasWrapped } from '@/dex/pool.utils'
import { usePoolCurrencyReserves, type CurrencyReserves } from '@/dex/queries/pool-currency-reserves.query'
import { useStore } from '@/dex/store/useStore'
import { useTokenBalances } from '@evm-ui/hooks/useTokenBalance'
import { Checkbox } from '@legacy-ui/Checkbox'
import { zip } from '@primitives/array.utils'
import type { Nullish } from '@primitives/objects.utils'
import { t } from '@ui/lib/i18n'
import { Amount } from '../../utils'

/**
 * Format the precision of the balanced value based on the USD price.
 * The decimals are determined by the USD price, so the result is accurate to around $0.1.
 */
function formatPrecision(balancedValue: BigNumber, usdPrice: number) {
  const decimals = Math.max(0, Math.ceil(Math.log10(usdPrice) + 1))
  return balancedValue.toFormat(decimals, BigNumber.ROUND_HALF_DOWN, { groupSeparator: '', decimalSeparator: '.' })
}

/**
 * Calculate new balanced form values based on the changed index and value, keeping the ratios of the other tokens.
 * This function is used to update the amounts in the form when a user changes the value of one of the inputs.
 */
function calculateBalancedValues(
  [value, changedIndex]: [string, number],
  oldAmounts: FormValues['amounts'],
  tokenAddresses: string[],
  { tokens, totalUsd }: CurrencyReserves,
): Amount[] {
  const reserves = Object.fromEntries(
    tokens.map(t => [t.tokenAddress, { usdPrice: t.usdRate, reserveRatio: t.balanceUsd / Number(totalUsd) }]),
  )
  const { reserveRatio: changedRatio, usdPrice: changedUsdPrice } = reserves[tokenAddresses[changedIndex]] ?? {}
  return lodash.zip(oldAmounts, tokenAddresses).map((tuple, index) => {
    const [amount, tokenAddress] = tuple as [Amount, string]
    if (changedIndex === index || !value) {
      return { ...amount, value }
    }
    const { usdPrice, reserveRatio } = reserves[tokenAddress] ?? {}
    if (usdPrice && reserveRatio && changedRatio) {
      const valueUsd = BigNumber(value).times(changedUsdPrice)
      const balancedValueUsd = BigNumber(valueUsd).times(reserveRatio).div(changedRatio)
      const balancedValue = balancedValueUsd.div(usdPrice)
      return { ...amount, value: formatPrecision(balancedValue, usdPrice) }
    }
    return amount
  })
}

export const FieldsDeposit = ({
  formProcessing,
  formValues,
  haveSigner,
  isSeed,
  updateFormValues,
}: {
  chainId: number | undefined
  blockchainId: string
  formProcessing: boolean
  formValues: FormValues
  haveSigner: boolean
  isSeed: boolean | Nullish
  updateFormValues: (
    updatedFormValues: Partial<FormValues>,
    loadMaxAmount: LoadMaxAmount | null,
    updatedMaxSlippage: string | null,
  ) => void
}) => {
  const {
    chainId,
    blockchainId,
    poolAddress,
    pool: { data: pool },
    isWrapped,
    setIsWrapped,
    tokens: { data: tokens },
    tokenAddresses: { data: tokenAddresses },
  } = usePoolContext()
  const maxLoading = useStore(state => state.poolDeposit.maxLoading)
  const { data: reserves } = usePoolCurrencyReserves({ chainId, poolAddress, isWrapped })
  const isBalancedAmounts = formValues.isBalancedAmounts

  const handleFormAmountChange = useCallback(
    (value: string, changedIndex: number) => {
      if (!tokenAddresses) return
      const { amounts } = useStore.getState().poolDeposit.formValues
      updateFormValues(
        isBalancedAmounts && reserves
          ? {
              amounts: calculateBalancedValues([value, changedIndex], amounts, tokenAddresses, reserves),
              isBalancedAmounts: 'by-form',
            }
          : { amounts: amounts.map((amount, index) => (index === changedIndex ? { ...amount, value } : amount)) },
        null,
        null,
      )
    },
    [updateFormValues, isBalancedAmounts, reserves, tokenAddresses],
  )

  const amountsInput = useMemo(() => {
    if (formValues.amounts.length > 0 || !tokens || !tokenAddresses) {
      return formValues.amounts
    }
    return tokens.map((token, idx) => ({ token, tokenAddress: tokenAddresses?.[idx], value: '' }))
  }, [formValues.amounts, tokens, tokenAddresses])

  const isDisabled = isSeed == null || isSeed || formProcessing

  const afterMaxClick = useCallback(
    (idx: number) => {
      if (!tokenAddresses) return
      const tokenAddress = tokenAddresses[idx]
      updateFormValues({ isBalancedAmounts: false }, { tokenAddress, idx }, null)
    },
    [tokenAddresses, updateFormValues],
  )

  const { address: userAddress } = useConnection()
  const userPoolBalances = useTokenBalances({ chainId, userAddress, tokenAddresses: tokenAddresses ?? [] })
  const tokenCount = useMemo(() => countBy(tokens), [tokens])

  return (
    <FieldsWrapper>
      {tokenAddresses &&
        tokens?.length === amountsInput.length &&
        zip(tokens, tokenAddresses).map(([token, tokenAddress], idx) => {
          const addressBalanceAmount = userPoolBalances[tokenAddress]?.data
          const haveSameTokenName = tokenCount[token] > 1
          const { value } = amountsInput[idx]
          const isDisableInput = isSeed == null || formProcessing || (isSeed && idx !== 0)

          return (
            <FieldToken
              // eslint-disable-next-line @eslint-react/no-array-index-key -- Existing violation before enabling this rule.
              key={`${tokenAddress}-${idx}`}
              idx={idx}
              amount={value}
              balance={userPoolBalances[tokenAddress]}
              disabled={isDisableInput}
              isNotEnough={haveSigner && !formProcessing && +(value || '0') > +(addressBalanceAmount ?? '0')}
              haveSameTokenName={haveSameTokenName}
              haveSigner={haveSigner}
              blockchainId={blockchainId}
              isMaxLoading={maxLoading === idx}
              token={token}
              tokenAddress={tokenAddress}
              handleAmountChange={handleFormAmountChange}
              afterMaxClick={afterMaxClick}
            />
          )
        })}

      {haveSigner && (
        <FieldsWrapper>
          <Checkbox
            isDisabled={isDisabled}
            isSelected={!!formValues.isBalancedAmounts}
            onChange={isBalancedAmounts =>
              updateFormValues({ isBalancedAmounts: isBalancedAmounts ? 'by-wallet' : false }, null, null)
            }
          >
            {t`Add all coins in a balanced proportion`}
          </Checkbox>
        </FieldsWrapper>
      )}

      {hasWrapped(pool) && formValues.isWrapped !== null && (
        <FieldsWrapper>
          <Checkbox
            isDisabled={isDisabled}
            isSelected={isWrapped}
            onChange={nextIsWrapped => {
              if (pool) {
                const wrapped = getTokens(pool, { wrapped: nextIsWrapped })
                setIsWrapped(nextIsWrapped)
                const cFormValues = lodash.cloneDeep(formValues)

                cFormValues.isWrapped = nextIsWrapped
                cFormValues.amounts = wrapped.tokens.map((token, idx) => ({
                  token,
                  tokenAddress: wrapped.tokenAddresses[idx],
                  value: '',
                }))
                updateFormValues(cFormValues, null, null)
              }
            }}
          >
            {t`Deposit Wrapped`}
          </Checkbox>
        </FieldsWrapper>
      )}
    </FieldsWrapper>
  )
}
