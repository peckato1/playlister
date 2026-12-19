import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface Props {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;  // right of the title
  children: ReactNode;
}

/** A card with a part of a page */
export default function Section({ title, subtitle, action, children }: Props) {
  return (
    <Paper component="section" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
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
