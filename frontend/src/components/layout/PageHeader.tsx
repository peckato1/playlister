import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Link from '../Link';

interface Props {
  kind?: string;  // what the page is about, e.g. Station
  title: ReactNode;
  meta?: ReactNode;  // one line under the title
  actions?: ReactNode;  // on the right, wrapping under the title on narrow screens
  breadcrumbs?: { label: string, to?: string }[];
}

/** The header of every page */
export default function PageHeader({ kind, title, meta, actions, breadcrumbs }: Props) {
  const { t } = useTranslation()
  return (
    <Stack spacing={2}>
      {breadcrumbs && (
        <Breadcrumbs aria-label={t('nav.breadcrumb')} sx={{ fontSize: 14, color: 'text.secondary' }}>
          {breadcrumbs.map(b => b.to
            ? <Link key={b.label} to={b.to}>{b.label}</Link>
            : <span key={b.label}>{b.label}</span>)}
        </Breadcrumbs>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2 }}>
        <Stack spacing={0.75} sx={{ minWidth: 0 }}>
          {kind && <Typography variant="overline" color="text.secondary">{kind}</Typography>}
          <Typography variant="h1" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
          {meta && <Typography component="div" variant="body2" color="text.secondary">{meta}</Typography>}
        </Stack>
        {actions && <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>{actions}</Box>}
      </Box>
    </Stack>
  )
}
