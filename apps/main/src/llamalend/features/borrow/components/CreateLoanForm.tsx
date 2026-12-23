import { type ChangeEvent, useCallback } from 'react'
import { LoanPreset } from '@/llamalend/constants'
import { getMaxBorrowAmount } from '@/llamalend/llama.utils'
import type { NetworkDict } from '@/llamalend/llamalend.types'
import { ControllerApprovalModal } from '@/llamalend/widgets/action-card/ControllerApprovalModal'
import { LoanActionSettings } from '@/llamalend/widgets/action-card/LoanActionSettings'
import { LoanFormTokenInput } from '@/llamalend/widgets/action-card/LoanFormTokenInput'
import { LowSolvencyActionModal } from '@/llamalend/widgets/action-card/LowSolvencyActionModal'
import type { IChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { EvmFormButton } from '@evm-ui/features/forms/EvmFormButton'
import Collapse from '@mui/material/Collapse'
import Stack from '@mui/material/Stack'
import type { Decimal } from '@primitives/decimal.utils'
import { assert } from '@primitives/objects.utils'
import { AlertDisableForm } from '@ui/features/forms/AlertDisableForm'
import { Form } from '@ui/features/forms/components/Form'
import { Balance } from '@ui/features/forms/controls/LargeTokenInput/Balance'
import { FormAlerts, HighPriceImpactAlert } from '@ui/features/forms/FormAlerts'
import { mapQuery, q, type Range } from '@ui/features/queries/util'
import { useCreateLoanPreset } from '@ui/features/storage/useLocalStorage'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { t } from '@ui/lib/i18n'
import { shouldBlockTransaction } from '@ui/lib/price-impact.util'
import { useMarketContext } from '../../market-context'
import { useCreateLoanForm } from '../hooks/useCreateLoanForm'
import { AdvancedCreateLoanOptions } from './AdvancedCreateLoanOptions'
import { BuyCollateralLink } from './BuyCollateralLink'
import { CreateLoanInfoList } from './CreateLoanInfoList'
import { HighLiquidationRiskAlert } from './HighLiquidationRiskAlert'
import { LeverageInput } from './LeverageInput'
import { LoanPresetSelector } from './LoanPresetSelector'

const { Spacing } = SizesAndSpaces

/**
 * The form contents for the create loan tab.
 * @param network The network configuration.
 * @param onPricesUpdated Callback to sync liquidation prices with the chart.
 */
export const CreateLoanForm = <ChainId extends IChainId>({
  networks,
  onPricesUpdated,
}: {
  networks: NetworkDict<ChainId>
  onPricesUpdated: (prices: Range<Decimal> | undefined) => void
}) => {
  const { chainId, controllerAddress, bands, marketType } = useMarketContext<ChainId>()
  const network = networks[chainId]
  const [preset, setPreset] = useCreateLoanPreset<LoanPreset>(LoanPreset.Safe)
  const {
    borrowToken,
    collateralToken,
    error,
    form,
    formErrors,
    isApproved,
    isControllerApproved,
    controllerApprovalModal,
    isPending,
    isLoading,
    userAddress,
    maxTokenValues: { collateral: maxCollateral, debt: maxDebt, setRange },
    onSubmit,
    disabledAlert,
    params,
    routes,
    values,
    leverage,
    exchangeRate,
    priceImpact,
    fullRepayPriceImpact,
    solvencyModal,
    isHighLiquidationRisk,
    isLeverageAvailable,
  } = useCreateLoanForm({ networks, preset, onPricesUpdated })

  const { update: updateForm } = form
  const toggleLeverage = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      updateForm({ leverageEnabled: event.target.checked, routeId: undefined }, { mode: 'immediate' }),
    [updateForm],
  )
  const maxDebtBalance = mapQuery(maxDebt, ({ maxDebt }) => maxDebt)
  const onMax = useCallback(() => {
    const { maxDebt: maxDebtAmount, routeProvider } = assert(maxDebt.data, 'expected max debt data')
    if (routeProvider) routes?.onChange(routeProvider)
    updateForm({ debt: getMaxBorrowAmount(maxDebtAmount, values.leverageEnabled) })
  }, [maxDebt.data, routes, updateForm, values.leverageEnabled])

  return (
    <Form
      onSubmit={onSubmit}
      footer={
        <CreateLoanInfoList
          marketType={marketType}
          controllerAddress={controllerAddress}
          form={form}
          params={params}
          values={values}
          isControllerApproved={isControllerApproved.data}
          collateralToken={collateralToken}
          borrowToken={borrowToken}
        />
      }
      data-testid="create-loan-form"
    >
      <Stack sx={{ gap: Spacing.xs }}>
        <LoanFormTokenInput
          label={t`Collateral`}
          token={collateralToken}
          blockchainId={network.blockchainId}
          name="userCollateral"
          form={form}
          max={{ ...q(maxCollateral), fieldName: 'maxCollateral' }}
          testId="borrow-collateral-input"
          network={network}
        />
        <LoanFormTokenInput
          label={t`Borrow`}
          token={borrowToken}
          blockchainId={network.blockchainId}
          name="debt"
          form={form}
          max={{ ...maxDebtBalance, fieldName: 'maxDebt', onMax }}
          hideBalance
          testId="borrow-debt-input"
          network={network}
          maxMessage={
            <Balance
              inline
              prefix={t`Max borrow:`}
              tooltip={t`Max borrow`}
              symbol={borrowToken?.symbol}
              balance={maxDebtBalance}
              onClick={onMax}
              buttonTestId="borrow-set-debt-to-max"
            />
          }
        />
      </Stack>
      {isLeverageAvailable && (
        <>
          <LeverageInput checked={values.leverageEnabled} leverage={leverage} onToggle={toggleLeverage} />
          <LoanActionSettings
            show={values.leverageEnabled}
            slippage={values.slippage}
            onSlippageChange={slippage => updateForm({ slippage }, { mode: 'immediate' })}
            routes={routes}
            exchangeRate={exchangeRate}
            priceImpact={priceImpact}
            collateralSymbol={collateralToken?.symbol}
            borrowSymbol={borrowToken?.symbol}
            userAddress={userAddress}
          />
        </>
      )}
      <LoanPresetSelector preset={preset} setPreset={setPreset} setRange={setRange}>
        <Collapse in={preset === LoanPreset.Custom}>
          <AdvancedCreateLoanOptions
            minBands={bands.minBands}
            maxBands={bands.maxBands}
            values={values}
            setRange={setRange}
          />
        </Collapse>
      </LoanPresetSelector>
      <HighPriceImpactAlert priceImpact={priceImpact} fullRepayPriceImpact={fullRepayPriceImpact} />
      <HighLiquidationRiskAlert isHighLiquidationRisk={isHighLiquidationRisk} />
      <EvmFormButton
        pending={isPending}
        loading={isLoading}
        disabled={form.isDisabled || shouldBlockTransaction(priceImpact, params.leverageEnabled ?? false)}
        label={[[isControllerApproved.data, isApproved.data].includes(false) && t`Approve`, t`Borrow`]}
        testId="create-loan-submit-button"
        connectWalletTestId="form-market-page"
      >
        {disabledAlert && <AlertDisableForm>{disabledAlert.message}</AlertDisableForm>}
      </EvmFormButton>
      {!disabledAlert && (
        <BuyCollateralLink chainId={chainId} blockchainId={network.blockchainId} token={collateralToken} />
      )}
      <LowSolvencyActionModal {...solvencyModal} action="borrow" tokenSymbol={collateralToken?.symbol} />
      <ControllerApprovalModal {...controllerApprovalModal} />
      <FormAlerts
        error={error}
        formErrors={formErrors}
        handledErrors={['userCollateral', 'maxCollateral', 'debt', 'maxDebt']}
        userAddress={userAddress}
      />
    </Form>
  )
}
