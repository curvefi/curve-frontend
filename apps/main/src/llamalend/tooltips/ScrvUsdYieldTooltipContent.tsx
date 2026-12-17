import { crvUsdPages } from '@evm-ui/shared/routes'
import Typography from '@mui/material/Typography'
import { InlineLink } from '@ui/components/InlineLink'
import { t } from '@ui/lib/i18n'

export const ScrvUsdYieldTooltipContent = () => (
  <>
    <Typography variant="bodySRegular">
      {t`Mint markets don't take deposits. Part of their borrow interest goes to scrvUSD: deposit crvUSD in the `}
      <InlineLink to={crvUsdPages.crvUsdStaking({ blockchainId: 'ethereum' })}>{t`Savings Vault`}</InlineLink>
      {t` to earn it.`}
    </Typography>
    <Typography variant="bodySRegular">
      {t`The share grows with how much crvUSD is in the vault, up to a cap. The rest goes to veCRV holders and the DAO.`}
    </Typography>
  </>
)
