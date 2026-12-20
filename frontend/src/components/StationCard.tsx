import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Link from './Link';
import OnAirBadge from './OnAirBadge';
import { formatDate } from '../i18n/format';
import { StationNow } from '../model';
import { interpretPath, stationPath, trackPath } from '../paths';

/** What a station is playing now */
export default function StationCard({ now }: { now: StationNow }) {
  const { t } = useTranslation()
  const since = now.since ? formatDate(now.since, 'time') : undefined

  return (
    <Paper component="article" sx={{ p: 2, minHeight: 150, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h3" component="h3" sx={{ fontSize: 14 }}>
          <Link to={stationPath(now.station)}>{now.station.name}</Link>
        </Typography>
        <OnAirBadge status={now.status} since={since} />
      </Box>

      {now.status === 'music' && now.track_name ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="subtitle1" component="p" sx={{ overflowWrap: 'anywhere' }}>
            {now.track ? <Link to={trackPath(now.track)}>{now.track_name}</Link> : now.track_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {now.interpret ? <Link to={interpretPath(now.interpret)}>{now.interpret_name}</Link> : now.interpret_name}
          </Typography>
        </Box>
      ) : (
        <Typography variant="body2" color="text.secondary">
          {now.status === 'no_music' ? t('stationCard.noMusic') : t('stationCard.unknown')}
        </Typography>
      )}

      <Link to={stationPath(now.station)} color="primary" variant="body2" sx={{ mt: 'auto', fontWeight: 500, fontSize: 13 }}>
        {t('stationCard.playlist')}
      </Link>
    </Paper>
  )
}
