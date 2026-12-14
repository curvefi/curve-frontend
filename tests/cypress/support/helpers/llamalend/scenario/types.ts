import type { Address, Hex } from 'viem'
import type { MarketTemplate } from '@/llamalend/llamalend.types'
import type { IChainId as LlamaChainId } from '@curvefi/llamalend-api/lib/interfaces'
import type { TenderlyWagmiConfigFromVNet } from '@cy/support/helpers/tenderly/vnet'
import { getTimeoutCategory, type TimeoutCategory } from '@cy/support/timeout-categories'
import type { TestMarket } from '../markets.constants'
import type { createMockLlamaApi } from './mocked/llama-api.mocks'

export type LoanForm =
  | 'create-loan'
  | 'borrow-more'
  | 'repay'
  | 'add-collateral'
  | 'remove-collateral'
  | 'improve-health'
  | 'close'
  | 'reset'
  | 'borrow-claim'
type SupplyForm = 'deposit' | 'withdraw' | 'stake' | 'unstake' | 'supply-claim'
type ScrvUsdForm = 'scrvusd-deposit' | 'scrvusd-withdraw'
export type LlamalendForm = LoanForm | SupplyForm | ScrvUsdForm

/** Where the repaid debt comes from: the wallet, or the position collateral sold through the kind's zap */
export type RepayFrom = 'wallet' | 'collateral'

export type ScenarioAssert = { beforeSubmit: () => void; afterSubmit: () => void }

/** Stubbed llamalend.js market, checks the exact calls each form makes */
export type MockedScenario = {
  mode: 'mocked'
  hasApi: true
  chainId: LlamaChainId
  llamaApi: ReturnType<typeof createMockLlamaApi>
  market: MarketTemplate
}

/** Real market on a Tenderly fork. The fork and the market are only available once the `before` hooks ran */
export type RpcScenario = {
  mode: 'rpc'
  hasApi: boolean
  chainId: LlamaChainId
  privateKey: Hex
  userAddress: Address
  readonly vnet: TenderlyWagmiConfigFromVNet['vnet']
  readonly market: TestMarket
}

/** The real app in e2e tests: no scenario to set up, only the mode for the form helpers */
type E2eScenario = { mode: 'e2e'; hasApi: true }

export type LlamalendScenario = MockedScenario | RpcScenario

/** Whether the leverage zap can act for the user, defaults to approved */
type ControllerApproval = { controllerApproved?: boolean }

/** What the form helpers read from the scenario */
export type FormScenario = Pick<LlamalendScenario | E2eScenario, 'mode' | 'hasApi'> & ControllerApproval

/** Submitting needs a wallet that can sign, which e2e tests don't have */
export type SubmitScenario = Pick<LlamalendScenario, 'mode' | 'hasApi'> & ControllerApproval

export const E2E_SCENARIO: E2eScenario = { mode: 'e2e', hasApi: true }

/** Timeouts for what needs a signing wallet, so not e2e */
export const getWalletTimeout = ({ mode }: SubmitScenario, operation: 'allowance' | 'submit') =>
  getTimeoutCategory('tenderly', operation, mode === 'mocked')

/** Mocked tests use the mock timeouts, rpc tests run on Tenderly and e2e tests on the public RPCs */
export const getScenarioTimeout = <Operation extends 'balances' | 'contractRead' | 'simulation'>(
  { mode }: FormScenario,
  operation: Operation,
) => getTimeoutCategory(mode === 'e2e' ? 'evm' : 'tenderly', operation, mode === 'mocked')

/** Mocked tests stub the router, the others call the real one */
export const ROUTES_TIMEOUTS: Record<FormScenario['mode'], TimeoutCategory> = {
  mocked: 'mock.router.routes',
  rpc: 'router.routes',
  e2e: 'router.routes',
}
