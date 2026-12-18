import { type ReactNode } from 'react'
import { normalize } from 'viem/ens'
import { useConnection, useEnsAddress, useEnsName } from 'wagmi'
import { useDexAppStats, useDexRoutes } from '@/dex/hooks/useDexAppStats'
import { networks as lendNetworks } from '@/lend/networks'
import { useLlamalendAppStats } from '@/llamalend/hooks/useLlamalendAppStats'
import { useLlamalendRoutes } from '@/llamalend/hooks/useLlamalendRoutes'
import { useWallet } from '@evm-ui/features/connect-wallet'
import { WagmiConnectModal } from '@evm-ui/features/connect-wallet/ui/WagmiConnectModal'
import {
  APP_LINK,
  AppMenuOption,
  type AppName,
  createChainOption,
  createChainOptions,
  LlamalendApps,
  Pages,
  routeToPage,
} from '@evm-ui/shared/routes'
import { EvmBanners } from '@evm-ui/shared/ui/EvmBanners'
import { shortenAddress } from '@evm-ui/utils'
import type { NetworkDef, NetworkMapping } from '@legacy-ui/utils'
import { type Address, EVM_ADDRESS_HEX_PATTERN } from '@primitives/address.utils'
import { Chain } from '@primitives/network.utils'
import { mapRecord, maybe } from '@primitives/objects.utils'
import { useLocation, useMatches } from '@tanstack/react-router'
import { Footer } from '@ui/features/layout/Footer'
import { getFooterSections } from '@ui/features/layout/Footer/footer-sections.util'
import { Header } from '@ui/features/layout/Header'
import { getHeaderSections } from '@ui/features/layout/Header/header-sections.util'
import { PageLayout } from '@ui/features/layout/PageLayout'
import { getNetworkSwitchHref } from '@ui/features/layout/switch-chain/switch-policies'
import type { Maintenance } from '@ui/features/maintenance/hooks/useMaintenance'
import { type TvlSource, useNetworksTVL } from '@ui/features/queries/prices-networks.query'
import { constQ, DISABLED_Q, q } from '@ui/features/queries/util'
import { t } from '@ui/lib/i18n'
import { EXTERNAL_LINKS } from '@ui/lib/resource.constants'

const useAppStats = (currentApp: AppName, network: NetworkDef) =>
  [
    useLlamalendAppStats({ chainId: network?.chainId, currentApp }, LlamalendApps.includes(currentApp)),
    useDexAppStats(network, currentApp === 'dex'),
  ].flat()

const useAppRoutes = (network: NetworkDef) => ({
  dao: APP_LINK.dao.routes,
  llamalend: useLlamalendRoutes(),
  dex: useDexRoutes(network),
  bridge: APP_LINK.bridge.routes,
})

const APP_TO_MENU = {
  dao: 'dao',
  crvusd: 'llamalend',
  lend: 'llamalend',
  llamalend: 'llamalend',
  dex: 'dex',
  bridge: 'bridge',
} as const satisfies Record<AppName, AppMenuOption>

const TVL_SOURCES: Record<AppMenuOption, TvlSource> = {
  dex: 'pool',
  llamalend: 'lending',
  dao: 'pool', // kind of irrelevant for tvl, since it only supports mainnet
  bridge: 'pool', // only shows lending chains in the form but shows all networks in selector
}

// Sometimes a network has been defined and needs to be accessed for legacy purposes, but we want to hide it from the list for whatever reason.
const HIDE_CHAINS: number[] = [Chain.ZkSync, Chain.Mantle, Chain.Fantom]

/** Resolves the given links based on current network and pathname */
const resolveLinks = ({ blockchainId, pathname }: { blockchainId: string; pathname: string }) =>
  mapRecord(APP_LINK, (_menu, { label, routes, routes: [route] }) => ({
    label,
    href: Pages[route.app].root({ blockchainId }),
    pages: routes.map(route => routeToPage(route, { blockchainId, pathname })),
  }))

const EXTERNAL_APPS = [{ href: EXTERNAL_LINKS.curve.labs, label: t`Labs` }]

const tryNormalizeEns = (input: string | undefined) => {
  try {
    if (input?.includes('.')) return normalize(input)
  } catch {
    /* ignore invalid ens while typing */
  }
}

const useAddress = (input: string | undefined) => {
  const name = tryNormalizeEns(input)
  const ens = useEnsAddress({ name, chainId: Chain.Ethereum })
  return name ? q(ens) : input ? constQ(EVM_ADDRESS_HEX_PATTERN.test(input) ? (input as Address) : null) : DISABLED_Q
}

const useAddressLabel = (address: Address) => {
  const ens = useEnsName({ address })
  return ens.data ? q({ data: ens.data, isLoading: ens.isLoading, error: ens.error }) : constQ(shortenAddress(address))
}

export const GlobalLayout = <TId extends string, TChainId extends number>({
  children,
  backendMaintenance,
  currentApp,
  network,
  networks,
}: {
  children: ReactNode
  backendMaintenance: Maintenance
  currentApp: AppName
  network: NetworkDef<TId, TChainId>
  networks: NetworkMapping<TId, TChainId>
}) => {
  const { connect, disconnect } = useWallet()
  const { address, isConnecting, isConnected } = useConnection()
  const addressLabel = useEnsName({ address }).data ?? maybe(address, shortenAddress)
  const { blockchainId, chainId } = network
  const location = useLocation()

  const currentMenu = APP_TO_MENU[currentApp]
  const routeContext = { blockchainId, pathname: location.pathname }
  const routes = Pages[currentApp]
  const sectionLinks = {
    legalHref: routes.legal({ blockchainId }),
    integrationsHref: routes.integrations({ blockchainId }),
  }

  const networkSwitch = useMatches().findLast(match => match.staticData.networkSwitch)?.staticData.networkSwitch ?? {
    type: 'same-page',
  }
  // Would be cool if can get rid of the app distinction in supported networks in a future PR.
  const supportedNetworks = createChainOptions(currentApp === 'lend' ? lendNetworks : networks, targetBlockchainId =>
    getNetworkSwitchHref(location, targetBlockchainId, networkSwitch),
  ).filter(n => !HIDE_CHAINS?.includes(n.chainId))

  return (
    <PageLayout
      header={
        <Header
          banners={
            <EvmBanners
              chainId={chainId}
              blockchainId={blockchainId}
              currentApp={currentApp}
              backendMaintenance={backendMaintenance}
              isConnected={isConnected}
            />
          }
          currentNetwork={createChainOption(network, location.href)}
          currentMenu={currentMenu}
          supportedNetworks={supportedNetworks}
          networkSwitch={networkSwitch}
          appStats={useAppStats(currentApp, network)}
          pages={useAppRoutes(network)[currentMenu].map(route => routeToPage(route, routeContext))}
          links={resolveLinks(routeContext)}
          externalLinks={EXTERNAL_APPS}
          sections={getHeaderSections(sectionLinks)}
          tvls={useNetworksTVL(TVL_SOURCES[currentMenu])}
          connectWalletProps={{ disconnect, address, addressLabel, isConnecting, isConnected, connect }}
        />
      }
      userAddress={address}
      connectModal={<WagmiConnectModal />}
      footer={
        <Footer
          sections={getFooterSections(sectionLinks)}
          impersonation={{ placeholder: t`0x… or name.eth`, useAddress, useAddressLabel }}
        />
      }
    >
      {children}
    </PageLayout>
  )
}
