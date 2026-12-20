import { ReactNode } from 'react';
import Box from '@mui/material/Box';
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

/** A row of headline numbers */
export default function StatTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5 }}>
      {tiles.map(tile => (
        <Paper key={tile.key ?? tile.label} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: 13 }}>{tile.label}</Typography>
          <Typography sx={{ fontSize: tile.small ? 20 : 28, lineHeight: '34px', fontWeight: 600 }}>
            {tile.value === undefined ? <Skeleton width="60%" /> : typeof tile.value === 'number' ? formatNumber(tile.value) : tile.value}
          </Typography>
          {tile.caption && <Typography variant="body2" color="text.secondary">{tile.caption}</Typography>}
        </Paper>
      ))}
    </Box>
  )
}
