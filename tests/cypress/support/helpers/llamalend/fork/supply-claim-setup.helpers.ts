import { range } from 'lodash'
import { type Address, createPublicClient, encodeFunctionData, http, parseAbi } from 'viem'
import { getRpcUrls } from '@cy/support/helpers/tenderly/vnet'
import type { CreateVirtualTestnetResponse } from '@cy/support/helpers/tenderly/vnet-create'
import { advanceVirtualNetworkClock } from '@cy/support/helpers/tenderly/vnet-time'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { loadTenderlyAccount } from '../../tenderly/account'
import { sendVnetTransaction } from '../../tenderly/vnet-tx'
import { REWARD_ACCRUAL_SECONDS } from '../forms/supply/supply.helpers'
import type { RpcScenario } from '../scenario/types'

const GAUGE_ABI = parseAbi([
  'function deposit(uint256 _value)',
  'function withdraw(uint256 _value)',
  'function user_checkpoint(address _addr) returns (bool)',
  'function manager() view returns (address)',
  'function add_reward(address _reward_token, address _distributor)',
  'function deposit_reward_token(address _reward_token, uint256 _amount, uint256 _epoch)',
  'function reward_count() view returns (uint256)',
  'function reward_tokens(uint256 _index) view returns (address)',
  'function claimable_reward(address _user, address _reward_token) view returns (uint256)',
])

const checkpointTenderlySupplyRewards = (
  {
    vnet,
    userAddress,
    gaugeAddress,
  }: { vnet: CreateVirtualTestnetResponse; userAddress: Address; gaugeAddress: Address }, // Some gauges expose freshly accrued rewards only after a user checkpoint updates internal reward accounting for that address.
) =>
  loadTenderlyAccount().then(TIMEOUTS['tenderly.submit'], async tenderlyAccount => {
    await sendVnetTransaction({
      tenderly: { ...tenderlyAccount, vnetId: vnet.id },
      tx: {
        from: userAddress,
        to: gaugeAddress,
        data: encodeFunctionData({ abi: GAUGE_ABI, functionName: 'user_checkpoint', args: [userAddress] }),
      },
    })
  })

export const prepareClaimRewards = (
  { vnet, userAddress }: RpcScenario,
  {
    gaugeAddress,
    rewardAccrualSeconds = REWARD_ACCRUAL_SECONDS,
  }: { gaugeAddress: Address; rewardAccrualSeconds?: number },
) => {
  // Time travel to accrue rewards for the staked position.
  advanceVirtualNetworkClock({ vnet, seconds: rewardAccrualSeconds })
  // Trigger gauge accounting refresh
  checkpointTenderlySupplyRewards({ vnet, userAddress, gaugeAddress })
  // Advance past the gauge checkpoint so gas estimation includes the checkpoint work required
  advanceVirtualNetworkClock({ vnet, seconds: 12 }) // todo: remove after llamalend.js fixes gas estimation
}

/** Some gauges also pay external rewards on top of CRV */
export const hasClaimableOtherRewards = ({
  vnet,
  userAddress,
  gaugeAddress,
}: {
  vnet: CreateVirtualTestnetResponse
  userAddress: Address
  gaugeAddress: Address
}) =>
  cy.then(TIMEOUTS['tenderly.contractRead'], async () => {
    const client = createPublicClient({ transport: http(getRpcUrls(vnet).publicRpcUrl) })
    const count = await client.readContract({ address: gaugeAddress, abi: GAUGE_ABI, functionName: 'reward_count' })
    const amounts = await Promise.all(
      range(Number(count)).map(async index =>
        client.readContract({
          address: gaugeAddress,
          abi: GAUGE_ABI,
          functionName: 'claimable_reward',
          args: [
            userAddress,
            await client.readContract({
              address: gaugeAddress,
              abi: GAUGE_ABI,
              functionName: 'reward_tokens',
              args: [BigInt(index)],
            }),
          ],
        }),
      ),
    )
    return amounts.some(amount => amount > 0n)
  })
