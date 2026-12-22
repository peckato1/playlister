import { Link as RouterLink, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Search from './Search';
import { LANGUAGES, currentLanguage, setLanguage } from '../../i18n';

const NAV = [
  { label: 'nav.nowPlaying', to: '/', match: (path: string) => path === '/' },
  { label: 'nav.stations', to: '/stations', match: (path: string) => path.startsWith('/stations') },
  { label: 'nav.charts', to: '/charts', match: (path: string) => path.startsWith('/charts') },
] as const

/** A small switch of the language, e.g. CS | EN; the full names are for screen readers and on hover */
function LanguageSwitch() {
  const { t } = useTranslation()
  return (
    <ToggleButtonGroup value={currentLanguage()} exclusive size="small" aria-label={t('language.label')}
      onChange={(_, value) => value && setLanguage(value)}
      sx={{ '& .MuiToggleButton-root': { px: 1, py: 0.25, minHeight: 32, fontSize: 12, fontWeight: 600 } }}>
      {LANGUAGES.map(language => (
        <ToggleButton key={language} value={language} lang={language} aria-label={t(`language.${language}`)} title={t(`language.${language}`)}>
          {language.toUpperCase()}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}

function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="currentColor" />
      <circle cx="14" cy="14" r="3" fill="#FFFFFF" />
      <path d="M8.5 19.5a7.8 7.8 0 0 1 0-11M19.5 8.5a7.8 7.8 0 0 1 0 11" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export default function Header() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <AppBar variant="outlined">
      <Container maxWidth="lg" sx={{ minHeight: 64, py: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 32px' }}>
        <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: 'primary.main', textDecoration: 'none' }}>
          <Logo />
          <Typography sx={{ fontWeight: 700, fontSize: 17, color: 'text.primary' }}>Playlister</Typography>
        </Box>
        <Box component="nav" aria-label={t('nav.label')} sx={{ display: 'flex', gap: 0.5 }}>
          {NAV.map(item => {
            const active = item.match(pathname)
            return (
              <Button
                key={item.to}
                component={RouterLink}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                sx={{
                  minHeight: 36, px: 1.5, fontWeight: 500,
                  color: active ? 'text.primary' : 'text.secondary',
                  bgcolor: active ? 'primary.light' : undefined,
                  boxShadow: active ? 'inset 0 -2px 0 var(--mui-palette-primary-main)' : undefined,
                }}
              >
                {t(item.label)}
              </Button>
            )
          })}
        </Box>
        <Box sx={{ flex: '1 1 280px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Search />
          <LanguageSwitch />
        </Box>
      </Container>
    </AppBar>
  )
}
