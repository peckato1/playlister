import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface Props {
  id?: string;  // to link to it
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;  // right of the title
  // the content is of other parameters, e.g. of the former period, until the new one comes: dimmed under a progress bar
  updating?: boolean;
  children: ReactNode;
}

/** A card with a part of a page */
export default function Section({ id, title, subtitle, action, updating = false, children }: Props) {
  const dimmed = { opacity: updating ? 0.45 : 1, transition: 'opacity 150ms' }
  return (
    <Paper component="section" id={id} aria-busy={updating} sx={{
      position: 'relative', scrollMarginTop: 80, p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0,
    }}>
      {/* in the rounded corners of the card, without clipping the content, e.g. its tooltips */}
      {updating && <LinearProgress sx={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        borderTopLeftRadius: 'inherit', borderTopRightRadius: 'inherit',
      }} />}
      {(title || action) && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
          <Box>
            {title && <Typography variant="h2">{title}</Typography>}
            {subtitle && <Typography variant="body2" color="text.secondary" sx={dimmed}>{subtitle}</Typography>}
          </Box>
          {action}
        </Box>
      )}
      <Box sx={{ ...dimmed, display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
        {children}
      </Box>
    </Paper>
  )
}
