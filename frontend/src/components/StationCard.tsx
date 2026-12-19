import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Link from './Link';
import OnAirBadge from './OnAirBadge';
import { StationNow } from '../model';

/** What a station is playing now */
export default function StationCard({ now }: { now: StationNow }) {
  const since = now.since ? dayjs(now.since).format('HH:mm') : undefined

  return (
    <Paper component="article" sx={{ p: 2, minHeight: 150, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h3" component="h3" sx={{ fontSize: 14 }}>
          <Link to={`/stations/${now.station.id}`}>{now.station.name}</Link>
        </Typography>
        <OnAirBadge status={now.status} since={since} />
      </Box>

      {now.status === 'music' && now.track_name ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="subtitle1" component="p" sx={{ overflowWrap: 'anywhere' }}>
            {now.track ? <Link to={`/tracks/${now.track.id}`}>{now.track_name}</Link> : now.track_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {now.interpret ? <Link to={`/interprets/${now.interpret.id}`}>{now.interpret_name}</Link> : now.interpret_name}
          </Typography>
        </Box>
      ) : (
        <Typography variant="body2" color="text.secondary">
          {now.status === 'no_music' ? 'Speech or a programme without a playlist.' : 'Český rozhlas did not say what is on air.'}
        </Typography>
      )}

      <Link to={`/stations/${now.station.id}`} color="primary" variant="body2" sx={{ mt: 'auto', fontWeight: 500, fontSize: 13 }}>
        Today’s playlist →
      </Link>
    </Paper>
  )
}
