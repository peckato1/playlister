import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface Props {
  id?: string;  // to link to it
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;  // right of the title
  children: ReactNode;
}

/** A card with a part of a page */
export default function Section({ id, title, subtitle, action, children }: Props) {
  return (
    <Paper component="section" id={id} sx={{ scrollMarginTop: 80, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
      {(title || action) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
          <Box>
            {title && <Typography variant="h2">{title}</Typography>}
            {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
          </Box>
          {action}
        </Box>
      )}
      {children}
    </Paper>
  )
}
