import { parseAbi } from 'viem'

export const ABI_VECRV = parseAbi([
  'function balanceOfAt(address addr, uint256 _block) view returns (uint256)',
  'function totalSupply() view returns (uint256 supply)',
  'function supply() view returns (uint256 supply)',
])
