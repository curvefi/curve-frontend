import { parseAbi } from 'viem'

export const abi = parseAbi([
  'event StartVote(uint256 indexed voteId, address indexed creator, string metadata, uint256 minBalance, uint256 minTime, uint256 totalSupply, uint256 creatorVotingPower)',
  'function getVote(uint256) view returns (bool, bool, uint64, uint64, uint64, uint64, uint256, uint256, uint256, bytes)',
  'function executeVote(uint256)',
  'function newVote(bytes _executionScript, string _metadata, bool _castVote, bool _executesIfDecided) returns (uint256 voteId)',
])
