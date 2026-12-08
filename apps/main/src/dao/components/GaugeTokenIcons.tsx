import { isLendingGauge } from '@/dao/queries/gauges.query'
import { GaugeFormattedData } from '@/dao/types/dao.types'
import { MarketIcon } from '@ui/components/MarketIcon'
import { TokenIcons } from '@ui/components/TokenIcons'

/** A lending market gauge lists its tokens as [collateral, borrow] and shows the market icon, other gauges their pool's tokens. */
export const GaugeTokenIcons = ({ gaugeData }: { gaugeData: GaugeFormattedData }) => {
  const { market, pool, tokens } = gaugeData
  const blockchainId = pool?.chain ?? market?.chain ?? ''
  const [collateralToken, borrowToken] = tokens ?? []
  return isLendingGauge(gaugeData) && tokens?.length === 2 ? (
    <MarketIcon blockchainId={blockchainId} collateralToken={collateralToken} borrowToken={borrowToken} />
  ) : (
    tokens && <TokenIcons blockchainId={blockchainId} tokens={tokens} />
  )
}
