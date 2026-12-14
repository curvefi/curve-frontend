import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Grid from '@mui/material/Grid'
import { SizesAndSpaces } from '@ui/features/themes/design/1_sizes_spaces'
import { useIsTiny } from '@ui/hooks/useBreakpoints'
import { useSwitch } from '@ui/hooks/useSwitch'
import { LlamaImg } from '@ui/images'
import { t } from '@ui/lib/i18n'
import { ImpersonationDialog } from '../../impersonation/ImpersonationDialog'
import type { ImpersonationOptions } from '../../impersonation/useImpersonationForm'
import { Description } from './Description'
import { type FooterSection } from './footer-sections.util'
import { Section } from './Section'

type FooterProps = { sections: FooterSection[]; impersonation?: ImpersonationOptions }

export const Footer = ({ sections, impersonation }: FooterProps) => {
  const [isModalOpen, openModal, closeModal] = useSwitch()
  const isTiny = useIsTiny()
  return (
    <Box
      component="footer"
      data-testid="footer"
      sx={{
        display: 'flex',
        justifyContent: 'center',
        backgroundColor: t => t.design.Layer[3].Fill,
        paddingInline: SizesAndSpaces.Spacing.lg,
        paddingBlock: SizesAndSpaces.Spacing.xl,
      }}
    >
      <Grid
        container
        spacing={SizesAndSpaces.Grid.Column_Spacing}
        data-testid="footer-content"
        sx={{ rowGap: SizesAndSpaces.Grid.Row_Spacing, position: 'relative', maxWidth: SizesAndSpaces.MaxWidth.page }}
      >
        <Grid size={{ mobile: 12, desktop: 3 }}>
          <Description />
        </Grid>

        {sections.map(section => (
          <Grid key={section.title} size={{ mobile: 12, tablet: 4, desktop: 3 }}>
            <Section {...section} isTiny={isTiny} />
          </Grid>
        ))}

        <ButtonBase
          aria-label={t`Impersonate an address`}
          sx={{ position: 'absolute', right: SizesAndSpaces.Spacing.lg }}
          onClick={openModal}
        >
          <Box component="img" src={LlamaImg} alt="" sx={{ height: SizesAndSpaces.IconSize.xxl }} />
        </ButtonBase>
        {isModalOpen && <ImpersonationDialog onClose={closeModal} {...impersonation} />}
      </Grid>
    </Box>
  )
}
