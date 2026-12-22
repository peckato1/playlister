import { Trans, useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import MuiLink from '@mui/material/Link';
import Typography from '@mui/material/Typography';

const REPOSITORY = 'https://github.com/peckato1/playlister'
/** The source of the playlists, see playlister/daemon/loaders */
const CZECH_RADIO = 'https://www.rozhlas.cz/'

/** The version of the build, from `git describe --tags`, e.g. v0.4.1 or v0.4.1-4-g360cb7d; dev when not given */
const VERSION: string = import.meta.env.VITE_VERSION || 'dev'

/** The page of the version: of the release when it is one, else of the commit the build is of */
function versionUrl(version: string) {
  if (/^v\d+(\.\d+)*$/.test(version)) return `${REPOSITORY}/releases/tag/${version}`
  const commit = version.match(/(?:^|-g)([0-9a-f]{7,40})(?:-dirty)?$/)
  return commit ? `${REPOSITORY}/commit/${commit[1]}` : undefined
}

export default function Footer() {
  const { t } = useTranslation()
  const url = versionUrl(VERSION)
  return (
    <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', mt: 'auto' }}>
      <Container maxWidth="lg" sx={{ py: 3, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px 32px' }}>
        <Typography variant="body2" color="text.secondary" sx={{ flex: '1 1 400px', maxWidth: 720 }}>
          <Trans i18nKey="footer.disclaimer" components={{
            cro: <MuiLink href={CZECH_RADIO} color="inherit" />,
            issues: <MuiLink href={`${REPOSITORY}/issues`} color="inherit" />,
          }} />
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
          Playlister{' '}
          {url
            ? <MuiLink href={url} color="inherit" title={t('footer.version')}>{VERSION}</MuiLink>
            : <span title={t('footer.version')}>{VERSION}</span>}
          {' · '}
          <MuiLink href={REPOSITORY} color="inherit">{t('footer.source')}</MuiLink>
        </Typography>
      </Container>
    </Box>
  )
}
