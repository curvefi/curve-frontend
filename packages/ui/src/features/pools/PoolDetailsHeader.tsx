import type { ReactNode } from 'react'
import type { Token } from '@primitives/address.utils'
import { PageHeader } from '@ui/components/PageHeader'
import { TokenIcons } from '@ui/components/TokenIcons'
import { WithSkeleton } from '@ui/components/WithSkeleton'
import { mapQuery, type QueryProp } from '@ui/features/queries/util'

/** Shared pool-page heading. Apps supply title and token queries and optional right-side content. */
export const PoolDetailsHeader = ({
  title,
  tokens,
  blockchainId,
  backHref,
  rightItems,
}: {
  title: QueryProp<string>
  tokens: QueryProp<Token[]>
  blockchainId: string
  backHref: string
  rightItems: ReactNode
}) => (
  <PageHeader
    backHref={backHref}
    title={title}
    subtitle={mapQuery(tokens, tokens => tokens.map(t => t.symbol).join(' / '))}
    icon={
      <WithSkeleton category="header.tokenIcon" loading={tokens.isLoading}>
        <TokenIcons blockchainId={blockchainId} tokens={tokens.data} overflowMode="stack" />
      </WithSkeleton>
    }
    rightItems={rightItems}
  />
)
