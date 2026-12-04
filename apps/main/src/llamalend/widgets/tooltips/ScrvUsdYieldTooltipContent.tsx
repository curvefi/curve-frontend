import { crvUsdPages } from '@evm-ui/shared/routes'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { t } from '@ui/lib/i18n'

export const ScrvUsdYieldTooltipContent = () => (
  <Typography variant="bodySRegular">
    {t`Mint markets don't accept direct supply. Their revenue goes to scrvUSD holders: deposit crvUSD in the `}
    <Link href={crvUsdPages.crvUsdStaking({ blockchainId: 'ethereum' })} target="_blank">
      Savings Vault
    </Link>
    {t` to earn this yield.`}
  </Typography>
)
