export const abi = [
  {
    name: 'add_gauge',
    outputs: [],
    inputs: [
      { type: 'address', name: 'gauge' },
      { type: 'int128', name: 'gaugeType' },
      { type: 'uint256', name: 'weight' },
    ],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const
