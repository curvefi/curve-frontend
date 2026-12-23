import type { StellarAddress, StellarContract } from '@/stellar/features/connect-wallet/address'
import { PoolPage } from '@/stellar/features/pool/PoolPage'
import { StellarPages } from '@/stellar/routes/routes'
import { mockLitePool } from '@cy/support/helpers/stellar/mock-lite-pool'
import { StellarTestWrapper } from '@cy/support/helpers/stellar/StellarTestWrapper'
import { createComponentTestRouter } from '@cy/support/routes'
import { RouterProvider } from '@tanstack/react-router'
import { queryClient } from '@ui/features/queries/query-client'
import { TEST_NETWORK } from './pool.helpers'

export const mountTestnetPoolPage = ({
  pool,
  account,
  isMissing = false,
}: {
  pool: StellarContract
  account: StellarAddress
  isMissing?: boolean
}) => {
  if (!isMissing) mockLitePool(pool)
  queryClient.clear()
  cy.mount(
    <StellarTestWrapper address={account}>
      <RouterProvider
        router={createComponentTestRouter({
          component: PoolPage,
          path: 'dex/$network/pools/$pool',
          initialEntry: StellarPages.pool({ network: TEST_NETWORK, pool }),
        })}
      />
    </StellarTestWrapper>,
  )
}
