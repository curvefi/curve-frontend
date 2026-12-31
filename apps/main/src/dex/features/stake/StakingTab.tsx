import { useConnection } from 'wagmi'
import { usePoolContext } from '@/dex/features/pool-context'
import { StakeForm } from './StakeForm'
import { UnstakeForm } from './UnstakeForm'

const useStakingFormKey = () => {
  const { chainId, poolAddress } = usePoolContext()
  const { address } = useConnection()
  return `${chainId}:${poolAddress}:${address ?? ''}`
}

export const StakeTab = () => <StakeForm key={useStakingFormKey()} />
export const UnstakeTab = () => <UnstakeForm key={useStakingFormKey()} />
