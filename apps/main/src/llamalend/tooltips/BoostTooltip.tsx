import { daoPages } from '@evm-ui/shared/routes'
import Typography from '@mui/material/Typography'
import { InlineLink } from '@ui/components/InlineLink'
import { TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

const BOOST_TITLE = t`Boost`

/** The boost providers have no per-market link yet, so they are named without links */
const BoostDescription = () => (
  <Typography variant="bodySRegular">
    {t`Multiplier on your CRV rewards from your veCRV, 1× to 2.5×. To raise it, `}
    <InlineLink to={daoPages.veCrv()}>{t`lock CRV`}</InlineLink>
    {t` for veCRV, or deposit through a boost provider (Convex, Stake DAO, Yearn).`}
  </Typography>
)

export const boostTooltip = () => ({
  title: BOOST_TITLE,
  body: (
    <TooltipWrapper>
      <BoostDescription />
      <TooltipFormula
        formula={t`Boost = min(0.4 × your stake + 0.6 × total stake × your veCRV share, your stake) ÷ (0.4 × your stake)`}
      />
    </TooltipWrapper>
  ),
})

export const boostCellTooltip = () => ({
  title: BOOST_TITLE,
  body: (
    <TooltipWrapper>
      <BoostDescription />
    </TooltipWrapper>
  ),
})
