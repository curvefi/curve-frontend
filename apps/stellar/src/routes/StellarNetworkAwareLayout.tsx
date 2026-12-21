import { asAddress, isValidAddress, shortenAddress } from '@/stellar/features/connect-wallet/address'
import { StellarConnectModal } from '@/stellar/features/connect-wallet/StellarConnectModal'
import { useWallet } from '@/stellar/features/connect-wallet/useWallet'
import { STELLAR_NETWORKS } from '@/stellar/lib/networks'
import type { Address } from '@primitives/address.utils'
import { recordEntries } from '@primitives/objects.utils'
import { shortenString } from '@primitives/string.utils'
import { HeadContent, Outlet, useLocation } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { GlobalBanner } from '@ui/features/banners/GlobalBanner'
import { ErrorBoundary } from '@ui/features/errors/ErrorBoundary'
import { ImpersonationBanner } from '@ui/features/impersonation/ImpersonationBanner'
import { Footer } from '@ui/features/layout/Footer'
import { getFooterSections } from '@ui/features/layout/Footer/footer-sections.util'
import { Header } from '@ui/features/layout/Header'
import { getHeaderSections } from '@ui/features/layout/Header/header-sections.util'
import { PageLayout } from '@ui/features/layout/PageLayout'
import { replaceNetworkInPath } from '@ui/features/layout/routes'
import type { ChainListOption } from '@ui/features/layout/switch-chain/ChainList'
import { BackendMaintenanceGuard } from '@ui/features/maintenance/components/BackendMaintenanceGuard'
import { useMaintenance } from '@ui/features/maintenance/hooks/useMaintenance'
import { BACKEND_MAINTENANCE } from '@ui/features/maintenance/maintenance.config'
import { constQ, DISABLED_Q, type QueryProp } from '@ui/features/queries/util'
import { notify } from '@ui/features/toast/Toast/notify'
import { useParams } from '@ui/hooks/router'
import { IS_CYPRESS } from '@ui/lib/env'
import { t } from '@ui/lib/i18n'
import { EXTERNAL_LINKS } from '@ui/lib/resource.constants'
import { StellarPages } from './routes'

const DEV_TOOLS = !IS_CYPRESS

const APP = 'dex' as const
const CHAIN_OPTIONS = recordEntries(STELLAR_NETWORKS).map(([blockchainId, n]) => ({
  ...n,
  blockchainId,
  isConfigured: true,
  href: StellarPages.root({ network: blockchainId }),
})) satisfies ChainListOption[]

const PLACEHOLDERS = {
  notImplementedCallback: () => {
    notify(t`Wallet network switching is not implemented yet.`, 'error')
    return Promise.resolve()
  },
  chain: CHAIN_OPTIONS[0],
  stats: [],
  tvl: constQ<Record<string, number>>({}),
}

const EXTERNAL_APPS = [{ href: EXTERNAL_LINKS.curve.labs, label: t`Labs` }]

const getAddress: (input: string | undefined) => QueryProp<Address | null> = input =>
  input ? constQ(isValidAddress(input) ? input : null) : DISABLED_Q
const getAddressLabel: (address: Address) => QueryProp<string> = address =>
  address ? constQ(shortenString(address)) : DISABLED_Q

export const StellarNetworkAwareLayout = () => {
  const { network, pool } = useParams<{ network?: string; pool?: string }>()
  const { href } = useLocation()
  const { address, connect, disconnect, isConnected, isConnecting, error } = useWallet()
  const backendMaintenance = useMaintenance(BACKEND_MAINTENANCE)

  const chain = CHAIN_OPTIONS.find(chain => chain.blockchainId === network) ?? PLACEHOLDERS.chain
  const params = { network: chain.blockchainId }
  const sectionLinks = { legalHref: StellarPages.legal(params), integrationsHref: StellarPages.integrations(params) }
  const pages = [
    { label: t`Pools`, href: StellarPages.pools(params) },
    { label: t`Create pool`, href: StellarPages.createPool(params) },
  ]
  const userAddress = asAddress(address)
  return (
    <ErrorBoundary title={t`Root route error`} userAddress={userAddress}>
      <HeadContent />
      <BackendMaintenanceGuard maintenance={backendMaintenance}>
        <PageLayout
          header={
            <Header
              networkSwitch={{ type: pool ? 'locked' : 'same-page' }}
              banners={
                <GlobalBanner
                  rootUrl={EXTERNAL_LINKS.curve.stellar}
                  connectError={error}
                  switchChain={PLACEHOLDERS.notImplementedCallback}
                  walletChainId={chain.chainId}
                  chainName={chain.name}
                  chainId={chain.chainId}
                  blockchainId={chain.blockchainId}
                  backendMaintenance={backendMaintenance}
                  isConnected={isConnected}
                >
                  <ImpersonationBanner />
                </GlobalBanner>
              }
              currentNetwork={chain}
              currentMenu={APP}
              supportedNetworks={CHAIN_OPTIONS.map(option => ({
                ...option,
                href: replaceNetworkInPath(href, option.blockchainId),
              }))}
              appStats={PLACEHOLDERS.stats}
              pages={pages}
              links={{ dex: { label: t`DEX`, href: chain.href, pages } }}
              externalLinks={EXTERNAL_APPS}
              sections={getHeaderSections(sectionLinks)}
              tvls={PLACEHOLDERS.tvl}
              connectWalletProps={{
                address: userAddress,
                addressLabel: shortenAddress(address),
                connect,
                disconnect,
                isConnected,
                isConnecting,
              }}
            />
          }
          userAddress={userAddress}
          connectModal={<StellarConnectModal />}
          footer={
            <Footer
              sections={getFooterSections(sectionLinks)}
              impersonation={{ placeholder: 'G…', useAddress: getAddress, useAddressLabel: getAddressLabel }}
            />
          }
        >
          <Outlet />
        </PageLayout>
        {DEV_TOOLS && <TanStackRouterDevtools />}
      </BackendMaintenanceGuard>
    </ErrorBoundary>
  )
}
