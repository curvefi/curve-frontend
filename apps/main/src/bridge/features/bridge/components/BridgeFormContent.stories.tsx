import { useEffect, useState } from 'react'
import { WagmiProvider } from 'wagmi'
import type { IFastBridgeNetwork } from '@curvefi/api/lib/bridge'
import { chains } from '@curvefi/prices-api'
import { createImpersonationConfig } from '@evm-ui/features/connect-wallet/impersonation/impersonation-config.ts'
import type { Decimal } from '@primitives/decimal.utils'
import { Chain } from '@primitives/network.utils'
import { fromEntries } from '@primitives/objects.utils'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { FormContent } from '@ui/features/forms/components/FormContent'
import { useFormValidation } from '@ui/features/forms/useFormValidation'
import { useFormValues } from '@ui/features/forms/useFormValues'
import { TestQueryProvider } from '@ui/features/queries/test-query.provider.test'
import { constQ, q } from '@ui/features/queries/util'
import { decimal } from '@ui/lib/decimal'
import type { BridgeFormContext, BridgeFormValues } from '../types'
import { bridgeFormValidationSuite } from '../validation/bridge.validation'
import { BridgeActionInfos } from './BridgeActionInfos'
import { BridgeFormContent, type BridgeFormContentParams } from './BridgeFormContent'
import { BridgeInfoAlert } from './BridgeInfoAlert'

// Copied from curve-js fastbridge docs
const SupportedNetworks: IFastBridgeNetwork[] = [
  {
    chainId: 42161,
    name: 'Arbitrum',
    fastBridgeAddress: '0x1F2aF270029d028400265Ce1dd0919BA8780dAe1',
    crvUsdAddress: '0x498Bf2B1e120FeD3ad3D42EA2165E9b73f99C1e5',
  },
  {
    chainId: 10,
    name: 'Optimism',
    fastBridgeAddress: '0xD16d5eC345Dd86Fb63C6a9C43c517210F1027914',
    crvUsdAddress: '0x417Ac0e078398C154EdFadD9Ef675d30Be60Af93',
  },
  {
    chainId: 252,
    name: 'Fraxtal',
    fastBridgeAddress: '0x3fE593E651Cd0B383AD36b75F4159f30BB0631A6',
    crvUsdAddress: '0x67bCae3700C0fd13FB1951C7801050349F8C5caa',
  },
]

// Mock networks for chain selection
const BridgeNetworks = [
  { chainId: Chain.Arbitrum, blockchainId: 'arbitrum' },
  { chainId: Chain.Optimism, blockchainId: 'optimism' },
  { chainId: Chain.Fraxtal, blockchainId: 'fraxtal' },
]

const BridgeNetworkSymbols = { [Chain.Arbitrum]: 'ETH', [Chain.Optimism]: 'ETH', [Chain.Fraxtal]: 'FRAX' } as Record<
  number,
  string
>

const BridgeForm = (props: BridgeFormContentParams) => {
  const [fromChainId, setFromChainId] = useState(SupportedNetworks[0].chainId)
  const [loading, setLoading] = useState(true)
  const walletBalance = q<Decimal>({ data: loading ? undefined : '1234', isLoading: loading, error: null })

  // Simulate loading at start
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000)
    return () => clearTimeout(timer)
  }, [])

  // Simulate wrong network
  const [isWrongNetwork, setIsWrongNetwork] = useState(props.isWrongNetwork)

  // Simulate approval required first
  const [isApproved, setIsApproved] = useState(props.isApproved ?? false)

  // Simulate bridge execution
  const [isPending, setIsPending] = useState(props.isPending)
  const inputs = useFormValues<BridgeFormValues, BridgeFormContext>({
    defaultValues: { amount: undefined },
    context: { chainId: fromChainId, userAddress: undefined },
  })
  const form = useFormValidation({
    inputs,
    validation: bridgeFormValidationSuite,
    computed: { min: constQ(0), max: constQ(10_000), walletBalance },
    isSubmitting: isPending,
    disabled: loading,
  })
  const { amount } = form.values

  return (
    <FormContent
      footer={
        <>
          <BridgeActionInfos
            bridgeCost={constQ(0.69)}
            gas={constQ({ estGasCostUsd: 0.12 })}
            isApproved={isApproved}
            nativeTokenSymbol={BridgeNetworkSymbols[fromChainId]}
          />
          <BridgeInfoAlert />
        </>
      }
    >
      <BridgeFormContent
        {...props}
        networks={BridgeNetworks}
        tvls={constQ(fromEntries(chains.map(chain => [chain, 1000000])))}
        fromChainId={fromChainId}
        form={form}
        walletBalance={walletBalance}
        inputBalanceUsd={amount && decimal(1.02 * +amount)} // Faking 1 crvUSD = $1.02
        isPending={isPending}
        isApproved={isApproved}
        isConnected={props.isConnected}
        isWrongNetwork={isWrongNetwork}
        onSubmit={() => {
          setIsPending(true)

          if (!isApproved) {
            setTimeout(() => {
              setIsPending(false)
              setIsApproved(true)
            }, 2000)
            return
          }

          setTimeout(() => {
            setIsPending(false)
          }, 2000)
        }}
        onChangeNetwork={() => setIsWrongNetwork(false)}
        onNetworkSelected={setFromChainId}
      />
    </FormContent>
  )
}

const meta: Meta<typeof BridgeFormContent> = {
  title: 'Bridge/Features/Bridge',
  args: { isPending: false, isWrongNetwork: false },
}

type Story = StoryObj<typeof BridgeFormContent>

export const Default: Story = {
  render: args => <BridgeForm {...args} />,
  parameters: { docs: { description: { story: 'Default bridge form' } } },
  args: { isConnected: true },
}

export const NotConnected: Story = {
  render: args => (
    <WagmiProvider config={createImpersonationConfig()}>
      <TestQueryProvider data={[]}>
        <BridgeForm {...args} />
      </TestQueryProvider>
    </WagmiProvider>
  ),
  parameters: { docs: { description: { story: 'No connected wallet' } } },
  args: { isConnected: false },
}

export const WrongNetwork: Story = {
  render: args => <BridgeForm {...args} />,
  parameters: { docs: { description: { story: 'Wallet is on the wrong network compared to from chain' } } },
  args: { isConnected: true, isWrongNetwork: true },
}

export default meta
