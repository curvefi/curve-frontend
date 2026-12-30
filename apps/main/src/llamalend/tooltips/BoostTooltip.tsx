import { daoPages } from '@evm-ui/shared/routes'
import Typography from '@mui/material/Typography'
import { InlineLink } from '@ui/components/InlineLink'
import { TooltipFormula, TooltipWrapper } from '@ui/components/TooltipComponents'
import { t } from '@ui/lib/i18n'

export const BOOST_TITLE = t`Boost`

/** The boost providers have no per-market link yet, so they are named without links */
const BoostDescription = () => (
  <Typography variant="bodySRegular">
    {t`Multiplier on your CRV rewards from your veCRV, 1× to 2.5×. To raise it, `}
    <InlineLink to={daoPages.veCrv()}>{t`lock CRV`}</InlineLink>
    {t` for veCRV, or deposit through a boost provider (Convex, Stake DAO, Yearn).`}
  </Typography>
)

export const BoostTooltipContent = () => (
  <TooltipWrapper>
    <BoostDescription />
    <TooltipFormula
      formula={t`Boost = min(0.4 × your stake + 0.6 × total stake × your veCRV share, your stake) ÷ (0.4 × your stake)`}
    />
  </TooltipWrapper>
)

export const boostTooltip = () => ({ title: BOOST_TITLE, body: <BoostTooltipContent /> })

/** A table cell explains itself with its own values: the formula stays in the column header */
export const boostCellTooltip = () => ({
  title: BOOST_TITLE,
  body: (
    <TooltipWrapper>
      <BoostDescription />
    </TooltipWrapper>
  ),
})
