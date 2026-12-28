import { parseAbi } from 'viem'

export const abi = parseAbi(['function lp_token() view returns (address)', 'function is_killed() view returns (bool)'])
