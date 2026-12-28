import { parseAbi } from 'viem'

export const abi = parseAbi(['function validateGauge(address gauge) view returns (bool)'])
