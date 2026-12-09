import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

export const TEST_PRIVATE_KEY = generatePrivateKey()
const TEST_ACCOUNT = privateKeyToAccount(TEST_PRIVATE_KEY)
export const TEST_ADDRESS = TEST_ACCOUNT.address
// Deterministic transaction hash with a mocked receipt in mocked component tests.
export const TEST_TX_HASH: `0x${string}` = '0xb664cb54f72491d8f459bb2a0db0bf074b30fa0fb1179a989ff4e1932291a69d'
