import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { formatNumber } from '../i18n/format';

interface Tile {
  key?: string;  // when the label is not unique or changes, e.g. with the language
  label: string;
  value?: ReactNode;  // undefined while loading
  small?: boolean;  // for longer values such as dates or names
  caption?: ReactNode;  // below the value
}

/**
 * A row of headline numbers; while updating, e.g. of the former period until the new one comes, dimmed under progress
 * bars like the sections
 */
export default function StatTiles({ tiles, updating = false, error = false }: {
  tiles: Tile[], updating?: boolean,
  error?: boolean,  // the values not loaded are a dash, not loading
}) {
  const dimmed = { opacity: updating ? 0.45 : 1, transition: 'opacity 150ms' }
  return (
    <Box aria-busy={updating} sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5 }}>
      {tiles.map(tile => (
        <Paper key={tile.key ?? tile.label} sx={{ position: 'relative', p: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {updating && <LinearProgress sx={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 3,
            borderTopLeftRadius: 'inherit', borderTopRightRadius: 'inherit',
          }} />}
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>{tile.label}</Typography>
          <Typography sx={{ ...dimmed, fontSize: tile.small ? 20 : 28, lineHeight: '34px', fontWeight: 600 }}>
            {tile.value === undefined ? (error ? '–' : <Skeleton width="60%" />) : typeof tile.value === 'number' ? formatNumber(tile.value) : tile.value}
          </Typography>
          {tile.caption && <Typography variant="body2" color="text.secondary" sx={dimmed}>{tile.caption}</Typography>}
        </Paper>
      ))}
    </Box>
  )
}
