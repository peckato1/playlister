import { Link as RouterLink, useLocation } from 'react-router';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Search from './Search';

const NAV = [
  { label: 'Now playing', to: '/', match: (path: string) => path === '/' || path.startsWith('/stations') },
  { label: 'Charts', to: '/charts', match: (path: string) => path.startsWith('/charts') },
]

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
  const { pathname } = useLocation()

  return (
    <AppBar variant="outlined">
      <Container maxWidth="lg" sx={{ minHeight: 64, py: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 32px' }}>
        <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: 'primary.main', textDecoration: 'none' }}>
          <Logo />
          <Typography sx={{ fontWeight: 700, fontSize: 17, color: 'text.primary' }}>Playlister</Typography>
        </Box>
        <Box component="nav" aria-label="Main" sx={{ display: 'flex', gap: 0.5 }}>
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
                {item.label}
              </Button>
            )
          })}
        </Box>
        <Box sx={{ flex: '1 1 280px', display: 'flex', justifyContent: 'flex-end', minWidth: 0 }}>
          <Search />
        </Box>
      </Container>
    </AppBar>
  )
}
