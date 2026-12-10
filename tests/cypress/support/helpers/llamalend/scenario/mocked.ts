import { setGasInfo, setLlamaApi } from '../test-context.helpers'
import { createAddCollateralScenario } from './mocked/add-collateral.mocks'
import { createBorrowClaimScenario } from './mocked/borrow-claim.mocks'
import { createBorrowMoreScenario } from './mocked/borrow-more.mocks'
import { createCreateLoanScenario } from './mocked/create-loan.mocks'
import { MOCK_CHAIN_ID } from './mocked/llama-api.mocks'
import { createRemoveCollateralScenario } from './mocked/remove-collateral.mocks'
import { createRepayScenario } from './mocked/repay.mocks'
import { createScrvUsdDepositScenario, createScrvUsdWithdrawScenario } from './mocked/scrvusd.mocks'
import { createResetPositionScenario, createSoftLiquidationScenario } from './mocked/soft-liquidation.mocks'
import { createClaimScenario } from './mocked/supply-claim.mocks'
import { createDepositScenario } from './mocked/supply-deposit.mocks'
import { createStakeScenario } from './mocked/supply-stake.mocks'
import { createUnstakeScenario } from './mocked/supply-unstake.mocks'
import { createWithdrawScenario } from './mocked/supply-withdraw.mocks'
import type { LlamalendForm, MockedScenario } from './types'

/** The stubbed market of each form */
const MOCKED_BUILDERS = {
  'create-loan': createCreateLoanScenario,
  'borrow-more': createBorrowMoreScenario,
  repay: createRepayScenario,
  'add-collateral': createAddCollateralScenario,
  'remove-collateral': createRemoveCollateralScenario,
  'improve-health': createSoftLiquidationScenario,
  close: createSoftLiquidationScenario,
  reset: createResetPositionScenario,
  'borrow-claim': createBorrowClaimScenario,
  deposit: createDepositScenario,
  withdraw: createWithdrawScenario,
  stake: createStakeScenario,
  unstake: createUnstakeScenario,
  'supply-claim': createClaimScenario,
  'scrvusd-deposit': createScrvUsdDepositScenario,
  'scrvusd-withdraw': createScrvUsdWithdrawScenario,
} as const satisfies Partial<Record<LlamalendForm, (options: never) => Pick<MockedScenario, 'llamaApi' | 'market'>>>

type MockedBuilders = typeof MOCKED_BUILDERS
type MockedForm = keyof MockedBuilders

/** The options of a form's scenario builder, to type the test case tables */
export type MockedOptions<F extends MockedForm> = Parameters<MockedBuilders[F]>[0]

/** A row of a form's test case table */
export type MockedTestCase<F extends MockedForm> = MockedOptions<F> & { title: string }

/**
 * Stubs the llamalend.js market for the form and installs it with the gas info, ready to mount.
 * Returns the form's inputs and expectations, and `assert` when the form checks its stub calls around submit.
 */
export const setupMockedScenario = <F extends MockedForm>(
  form: F,
  options: NoInfer<MockedOptions<F>>,
): ReturnType<MockedBuilders[F]> & MockedScenario => {
  const built = (MOCKED_BUILDERS[form] as (options: unknown) => ReturnType<MockedBuilders[F]>)(options)
  setLlamaApi(built.llamaApi)
  setGasInfo({ chainId: MOCK_CHAIN_ID })
  return { ...built, mode: 'mocked', hasApi: true, chainId: MOCK_CHAIN_ID } as ReturnType<MockedBuilders[F]> &
    MockedScenario
}
