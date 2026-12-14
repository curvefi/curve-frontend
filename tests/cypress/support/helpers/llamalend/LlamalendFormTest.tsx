import { noop } from 'lodash'
import { MarketContextProvider } from 'main/src/llamalend/features/market-context/MarketContextProvider'
import type { ReactNode } from 'react'
import { useLendMarket } from '@/lend/hooks/useLendMarket'
import { BorrowClaimForm } from '@/llamalend/features/borrow/components/BorrowClaimForm'
import { CreateLoanForm } from '@/llamalend/features/borrow/components/CreateLoanForm'
import { ClosePositionForm } from '@/llamalend/features/manage-liquidation/ui/tabs/ClosePositionForm'
import { ImproveHealthForm } from '@/llamalend/features/manage-liquidation/ui/tabs/ImproveHealthForm'
import { ResetPositionForm } from '@/llamalend/features/manage-liquidation/ui/tabs/ResetPositionForm'
import { AddCollateralForm } from '@/llamalend/features/manage-loan/components/AddCollateralForm'
import { BorrowMoreForm } from '@/llamalend/features/manage-loan/components/BorrowMoreForm'
import { RemoveCollateralForm } from '@/llamalend/features/manage-loan/components/RemoveCollateralForm'
import { RepayForm } from '@/llamalend/features/manage-loan/components/RepayForm'
import { DepositForm } from '@/llamalend/features/supply/components/DepositForm'
import { StakeForm } from '@/llamalend/features/supply/components/StakeForm'
import { SupplyClaimTab } from '@/llamalend/features/supply/components/SupplyClaimTab'
import { UnstakeForm } from '@/llamalend/features/supply/components/UnstakeForm'
import { WithdrawForm } from '@/llamalend/features/supply/components/WithdrawForm'
import { getMarketType as getTemplateMarketType } from '@/llamalend/llama.utils'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import { ScrvUsdDepositForm } from '@/loan/components/PageCrvUsdStaking/ScrvUsdDepositForm'
import { ScrvUsdWithdrawForm } from '@/loan/components/PageCrvUsdStaking/ScrvUsdWithdrawForm'
import { useMintMarket } from '@/loan/hooks/useMintMarket'
import { ChainId as MintChain } from '@/loan/types/loan.types'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import { ComponentTestWrapper } from '@cy/support/helpers/ComponentTestWrapper'
import { createTenderlyWagmiConfigFromVNet } from '@cy/support/helpers/tenderly'
import { TEST_ADDRESS } from '@cy/support/helpers/test-account'
import { CurveContext } from '@evm-ui/features/connect-wallet/lib/CurveContext'
import { CurveProvider } from '@evm-ui/features/connect-wallet/lib/CurveProvider'
import { ConnectState } from '@evm-ui/features/connect-wallet/lib/types'
import { useWallet } from '@evm-ui/features/connect-wallet/lib/useWallet'
import { CHAIN_BLOCKCHAIN_IDS } from '@evm-ui/features/connect-wallet/lib/wagmi/constants'
import { MarketType } from '@evm-ui/types/market'
import Box from '@mui/material/Box'
import type { Decimal } from '@primitives/decimal.utils'
import { Chain } from '@primitives/network.utils'
import { Loading } from '@ui/components/Loading'
import { FormPlacementProvider } from '@ui/features/form-context/FormPlacementProvider'
import { constQ, type Range } from '@ui/features/queries/util'
import { getMarketType } from './kinds'
import { fakeCollateralEvents } from './scenario/mocked/llama-api.mocks'
import type { LlamalendForm, LlamalendScenario, MockedScenario, RpcScenario } from './scenario/types'
import { llamaNetworks } from './test-context.helpers'
import { mockedWagmiConfig } from './test-wagmi.helpers'

type FormProps = { onPricesUpdated: (prices: Range<Decimal> | undefined) => void }

const collateralEvents = constQ(fakeCollateralEvents)

// todo: soft liquidation should be detected not forced by choosing a form. However, that detection is in the separate apps for now.
const FORMS: Record<LlamalendForm, (props: FormProps) => ReactNode> = {
  'create-loan': props => <CreateLoanForm networks={llamaNetworks} {...props} />,
  'borrow-more': props => <BorrowMoreForm networks={llamaNetworks} collateralEvents={collateralEvents} {...props} />,
  repay: props => <RepayForm networks={llamaNetworks} collateralEvents={collateralEvents} {...props} />,
  'add-collateral': props => <AddCollateralForm networks={llamaNetworks} {...props} />,
  'remove-collateral': props => <RemoveCollateralForm networks={llamaNetworks} {...props} />,
  'improve-health': () => <ImproveHealthForm networks={llamaNetworks} collateralEvents={collateralEvents} />,
  close: () => <ClosePositionForm networks={llamaNetworks} />,
  reset: () => <ResetPositionForm networks={llamaNetworks} />,
  'borrow-claim': () => <BorrowClaimForm networks={llamaNetworks} />,
  deposit: () => <DepositForm networks={llamaNetworks} />,
  withdraw: () => <WithdrawForm networks={llamaNetworks} />,
  stake: () => <StakeForm networks={llamaNetworks} />,
  unstake: () => <UnstakeForm networks={llamaNetworks} />,
  'supply-claim': () => <SupplyClaimTab networks={llamaNetworks} />,
  'scrvusd-deposit': () => <ScrvUsdDepositForm network={CHAIN_BLOCKCHAIN_IDS[Chain.Ethereum]} />,
  'scrvusd-withdraw': () => <ScrvUsdWithdrawForm network={CHAIN_BLOCKCHAIN_IDS[Chain.Ethereum]} />,
}

const MarketForm = ({
  market,
  marketType,
  chainId,
  children,
}: {
  market: MarketTemplate
  marketType: MarketType
  chainId: LlamaChainId
  children: ReactNode
}) => (
  <MarketContextProvider
    network={llamaNetworks[chainId]}
    marketQuery={constQ(market)}
    apiMarket={constQ(undefined)}
    marketType={marketType}
  >
    <Box sx={{ maxWidth: 520 }}>
      <FormPlacementProvider placement="inline">{children}</FormPlacementProvider>
    </Box>
  </MarketContextProvider>
)

/**
 * Runs `useWallet()` once so the module-level wallet state is hydrated in tests.
 * Some query validators read `useWallet.getState().provider` directly.
 */
const WalletStateSync = () => {
  useWallet()
  return null
}

const MockedProviders = ({
  scenario: { llamaApi, market },
  children,
}: {
  scenario: MockedScenario
  children: ReactNode
}) => (
  <ComponentTestWrapper config={mockedWagmiConfig}>
    <CurveContext
      value={{
        connectState: ConnectState.SUCCESS,
        isHydrated: true,
        isInitialized: true,
        llamaApi: llamaApi as never,
        wallet: { provider: { request: () => Promise.resolve(undefined) }, address: TEST_ADDRESS },
        provider: {} as never, // Intentionally unused here; gas info is seeded via setGasInfo() in test context.
      }}
    >
      <WalletStateSync />
      <MarketForm market={market} marketType={getTemplateMarketType(market)} chainId={llamaApi.chainId}>
        {children}
      </MarketForm>
    </CurveContext>
  </ComponentTestWrapper>
)

/** Loads the real market from llamalend.js once the wallet is connected to the fork */
const RpcMarketForm = ({ scenario: { market, chainId }, children }: { scenario: RpcScenario; children: ReactNode }) => {
  const marketType = getMarketType(market)
  const { data: lendMarket, error: lendError } = useLendMarket(
    { chainId, rMarket: market.id },
    marketType === MarketType.Lend,
  )
  const { data: mintMarket, error: mintError } = useMintMarket(
    { chainId: chainId as MintChain, rMarket: market.id },
    marketType === MarketType.Mint,
  )
  const loaded = lendMarket ?? mintMarket
  const error = lendError ?? mintError
  return loaded ? (
    <MarketForm market={loaded} marketType={marketType} chainId={chainId}>
      {children}
    </MarketForm>
  ) : error ? (
    `Error retrieving market: ${error.message}`
  ) : (
    <Loading />
  )
}

const RpcProviders = ({ scenario, children }: { scenario: RpcScenario; children: ReactNode }) => (
  <ComponentTestWrapper
    config={createTenderlyWagmiConfigFromVNet({ vnet: scenario.vnet, account: scenario.privateKey })}
    autoConnect
  >
    <CurveProvider app="llamalend" network={llamaNetworks[scenario.chainId]} onChainUnavailable={console.error}>
      <RpcMarketForm scenario={scenario}>{children}</RpcMarketForm>
    </CurveProvider>
  </ComponentTestWrapper>
)

/** Mounts the scenario's market with the wallet and llamalend.js of its mode, around any content */
export const LlamalendTestProviders = ({ scenario, children }: { scenario: LlamalendScenario; children: ReactNode }) =>
  scenario.mode === 'mocked' ? (
    <MockedProviders scenario={scenario}>{children}</MockedProviders>
  ) : (
    <RpcProviders scenario={scenario}>{children}</RpcProviders>
  )

/** Mounts one LlamaLend form, mocked or on a fork depending on the scenario */
export const LlamalendFormTest = ({
  scenario,
  form,
  onPricesUpdated = noop,
}: { scenario: LlamalendScenario; form: LlamalendForm } & Partial<FormProps>) => (
  <LlamalendTestProviders scenario={scenario}>{FORMS[form]({ onPricesUpdated })}</LlamalendTestProviders>
)
