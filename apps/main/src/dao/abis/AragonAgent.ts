import { parseAbi } from 'viem'

export const abi = parseAbi(['function execute(address _target, uint256 _ethValue, bytes _data)'])
