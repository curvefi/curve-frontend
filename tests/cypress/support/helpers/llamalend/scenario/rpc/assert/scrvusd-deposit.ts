import { createPublicClient, erc20Abi, formatUnits, http, type Address } from 'viem'
import { TIMEOUTS } from '@cy/support/timeout-categories'
import { CRVUSD_ADDRESS, SCRVUSD_VAULT_ADDRESS } from '@evm-ui/utils'
import type { Decimal } from '@primitives/decimal.utils'
import { decimalCompare } from '@ui/lib/decimal'
import { CRVUSD_DECIMALS } from '../../../fork/supply-setup.helpers'

const readCrvUsdAllowance = ({ publicRpcUrl, userAddress }: { publicRpcUrl: string; userAddress: Address }) =>
  cy.then(TIMEOUTS['tenderly.allowance'], async () => {
    const publicClient = createPublicClient({ transport: http(publicRpcUrl) })
    const allowance = await publicClient.readContract({
      address: CRVUSD_ADDRESS,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [userAddress, SCRVUSD_VAULT_ADDRESS],
    })

    return formatUnits(allowance, CRVUSD_DECIMALS) as Decimal
  })

export const checkScrvUsdDepositAllowance = ({
  approveInfinite,
  publicRpcUrl,
  userAddress,
  depositAmount,
}: {
  approveInfinite: boolean
  publicRpcUrl: string
  userAddress: Address
  depositAmount: Decimal
}) =>
  readCrvUsdAllowance({ publicRpcUrl, userAddress }).should(allowance =>
    expect(decimalCompare(allowance, approveInfinite ? depositAmount : '0')).to.equal(approveInfinite ? 1 : 0),
  )
