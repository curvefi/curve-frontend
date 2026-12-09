import '@/analytics/llamadash'
import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { redirectTo } from '@ui/hooks/router'
import { rootRoute } from './root.routes'
import { createSharedRoutes } from './shared.routes'

const page = (name: 'PageOverview' | 'PageDao' | 'PageDex' | 'PageLlamalend' | 'PageEcosystem') =>
  lazyRouteComponent(() => import('@/analytics/components/PageAnalytics'), name)

const analyticsLayoutRoute = createRoute({ getParentRoute: () => rootRoute, path: 'analytics' })

const layoutProps = { getParentRoute: () => analyticsLayoutRoute }

export const analyticsRoutes = analyticsLayoutRoute.addChildren([
  ...createSharedRoutes('analytics', layoutProps),
  createRoute({
    path: '$network',
    loader: ({ params: { network } }) => redirectTo(`/analytics/${network}/overview`),
    ...layoutProps,
  }),
  createRoute({
    path: '$network/home',
    loader: ({ params: { network } }) => redirectTo(`/analytics/${network}/overview`),
    ...layoutProps,
  }),
  createRoute({ path: '$network/overview', component: page('PageOverview'), ...layoutProps }),
  createRoute({ path: '$network/dao', component: page('PageDao'), ...layoutProps }),
  createRoute({ path: '$network/dex', component: page('PageDex'), ...layoutProps }),
  createRoute({ path: '$network/llamalend', component: page('PageLlamalend'), ...layoutProps }),
  createRoute({ path: '$network/ecosystem', component: page('PageEcosystem'), ...layoutProps }),
])
