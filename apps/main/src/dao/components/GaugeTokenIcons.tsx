import { GaugeFormattedData } from '@/dao/types/dao.types'
import { MarketIcon } from '@ui/components/MarketIcon'
import { TokenIcons } from '@ui/components/TokenIcons'

export const GaugeTokenIcons = ({ gaugeData: { market, pool, tokens } }: { gaugeData: GaugeFormattedData }) => {
  const blockchainId = pool?.chain ?? market?.chain ?? ''
  const [collateralToken, borrowToken] = tokens ?? []
  return market && tokens?.length === 2 ? (
    <MarketIcon blockchainId={blockchainId} collateralToken={collateralToken} borrowToken={borrowToken} />
  ) : (
    tokens && <TokenIcons blockchainId={blockchainId} tokens={tokens} />
  )
}
