import { encodeFunctionData, isAddressEqual, parseEventLogs } from 'viem'
import { mainnet } from 'viem/chains'
import { useConfig } from 'wagmi'
import { abi as abiAgent } from '@/dao/abis/AragonAgent'
import { abi as abiVoting } from '@/dao/abis/AragonVoting'
import { abi as abiGaugeControllerAdmin } from '@/dao/abis/GaugeControllerAdmin'
import { useEvmMutation } from '@evm-ui/queries/useEvmMutation'
import { ARAGON_OWNERSHIP_AGENT, ARAGON_OWNERSHIP_VOTING, GAUGE_CONTROLLER_ADMIN } from '@evm-ui/utils'
import type { Address, Hex } from '@primitives/address.utils'
import { assert } from '@primitives/objects.utils'
import { t } from '@ui/lib/i18n'
import { writeContract } from '@wagmi/core'
import type { CreateVoteForm, CreateVoteMutation } from '../types'
import { createVoteValidationSuite } from '../validation/create-vote.validation'

const buildEvmScript = (gaugeAddress: Address) => {
  const callData = encodeFunctionData({
    abi: abiGaugeControllerAdmin,
    functionName: 'add_gauge',
    args: [gaugeAddress, 0n, 0n],
  })

  const agentCalldata = encodeFunctionData({
    abi: abiAgent,
    functionName: 'execute',
    args: [GAUGE_CONTROLLER_ADMIN, 0n, callData],
  }).substring(2)

  const length = Math.floor(agentCalldata.length / 2)
    .toString(16)
    .padStart(8, '0')

  return `0x00000001${ARAGON_OWNERSHIP_AGENT.substring(2)}${length}${agentCalldata}` as Hex
}

const uploadDescriptionToIpfs = async (description: string, pinataJwt: string) => {
  const voteDescription = description.replace(/(\r\n|\n|\r)/gm, '')

  const formData = new FormData()
  formData.append(
    'file',
    new Blob([JSON.stringify({ text: voteDescription })], { type: 'application/json' }),
    'vote.json',
  )
  formData.append('pinataMetadata', JSON.stringify({ name: 'curve-gauge-vote' }))
  formData.append('pinataOptions', JSON.stringify({ cidVersion: 0 }))

  const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${pinataJwt}` },
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`IPFS pin failed: ${response.status} ${await response.text()}`)
  }

  const { IpfsHash } = (await response.json()) as { IpfsHash: string }

  return IpfsHash
}

// Mutation variables are logged, so keep the JWT in the hook closure.
export const useCreateVoteMutation = ({ pinataJwt, onReset }: { pinataJwt?: string; onReset: () => void }) => {
  const config = useConfig()

  const { mutate, data, error, isPending, isSuccess } = useEvmMutation<CreateVoteMutation>({
    mutationKey: [{ chainId: mainnet.id, name: 'create-gauge-vote' }] as const,
    mutationFn: async ({ gaugeAddress, description }) => {
      const evmScript = buildEvmScript(gaugeAddress)
      const ipfsHash = await uploadDescriptionToIpfs(description, assert(pinataJwt, t`Pinata JWT is required`))
      const hash = await writeContract(config, {
        chainId: mainnet.id,
        abi: abiVoting,
        address: ARAGON_OWNERSHIP_VOTING,
        functionName: 'newVote',
        args: [evmScript, `ipfs:${ipfsHash}`, false, false],
      })
      return { hash }
    },
    validationSuite: createVoteValidationSuite,
    validationParams: {},
    pendingMessage: () => t`Creating gauge addition vote...`,
    successMessage: () => t`Gauge addition vote created`,
    onReset,
  })

  const votes = parseEventLogs({
    abi: abiVoting,
    eventName: 'StartVote',
    logs: data?.receipt.logs.filter(log => isAddressEqual(log.address, ARAGON_OWNERSHIP_VOTING)) ?? [],
  })
  const voteId = votes.length === 1 ? votes[0].args.voteId : undefined

  const onSubmit = ({ gaugeAddress, description }: CreateVoteForm) =>
    mutate({ gaugeAddress, description } as CreateVoteMutation)
  return { onSubmit, error, isPending, isSuccess, voteId }
}
