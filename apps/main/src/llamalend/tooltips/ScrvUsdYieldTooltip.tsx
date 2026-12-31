import { SCRVUSD_YIELD_TITLE } from '@/llamalend/constants'
import { crvUsdPages } from '@evm-ui/shared/routes'
import Typography from '@mui/material/Typography'
import { InlineLink } from '@ui/components/InlineLink'
import { t } from '@ui/lib/i18n'

export const scrvUsdYieldTooltip = () => ({
  title: SCRVUSD_YIELD_TITLE,
  body: (
    <>
      <Typography variant="bodySRegular">{t`Projected yearly yield of scrvUSD at its current payout rate.`}</Typography>
      <Typography variant="bodySRegular">
        {t`Mint markets take no deposits. Part of their interest goes to scrvUSD: deposit crvUSD in the `}
        <InlineLink to={crvUsdPages.crvUsdStaking({ blockchainId: 'ethereum' })}>{t`Savings Vault`}</InlineLink>
        {t` to earn it.`}
      </Typography>
      <Typography variant="bodySRegular">
        {t`The share grows with the vault's size, up to a cap. The rest goes to veCRV holders and the DAO.`}
      </Typography>
    </>
  ),
})
