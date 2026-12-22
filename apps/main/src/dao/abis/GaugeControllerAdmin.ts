import { parseAbi } from 'viem'

export const abi = parseAbi([
  'function gauge_types(address gauge) view returns (int128)',
  'function add_gauge(address gauge, int128 gaugeType, uint256 weight)',
])
