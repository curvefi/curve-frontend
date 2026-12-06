import { crvUsdPages } from '@evm-ui/shared/routes'
import Typography from '@mui/material/Typography'
import { InlineLink } from '@ui/components/InlineLink'
import { t } from '@ui/lib/i18n'

export const ScrvUsdYieldTooltipContent = () => (
  <Typography variant="bodySRegular">
    {t`Mint markets don't accept direct supply. Their revenue goes to scrvUSD holders: deposit crvUSD in the `}
    <InlineLink to={crvUsdPages.crvUsdStaking({ blockchainId: 'ethereum' })}>{t`Savings Vault`}</InlineLink>
    {t` to earn this yield.`}
  </Typography>
)
