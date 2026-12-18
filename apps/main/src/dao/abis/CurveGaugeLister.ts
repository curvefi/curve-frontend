import { parseAbi } from 'viem'

export const abi = parseAbi([
  'function FEE() view returns (uint256)',
  'function paused() view returns (bool)',
  'function listGauge(address gauge)',
])
