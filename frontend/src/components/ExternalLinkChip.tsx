import { ReactNode } from 'react';
import Link from '@mui/material/Link';

/** A link to another site, as a rounded chip opened in a new tab */
export default function ExternalLinkChip({ href, icon, children }: { href: string, icon?: ReactNode, children: ReactNode }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      underline="none"
      color="inherit"
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 0.75, minHeight: 36, px: 1.5,
        border: 1, borderColor: 'var(--mui-palette-divider)', borderRadius: 999, bgcolor: 'background.paper',
        fontSize: 13, fontWeight: 500, '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
      }}
    >
      {icon} {children} <span aria-hidden>↗</span>
    </Link>
  )
}
