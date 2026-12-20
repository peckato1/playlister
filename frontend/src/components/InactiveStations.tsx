import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Link from './Link';
import { formatDay } from './summaryTiles';
import { useApi } from '../hooks/useApi';
import { Paginated, PlaysSummary, Station } from '../model';
import { stationPath } from '../paths';

/** The stations no longer fetched, with their history; hidden until shown, so their summaries load only then */
export default function InactiveStations() {
  const { t } = useTranslation()
  const [shown, setShown] = useState(false)
  const stations = useApi<Paginated<Station>>('/stations', { limit: 500 })
  const inactive = (stations.data?.data ?? []).filter(s => !s.active)
  if (inactive.length === 0) return null

  return (
    <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="overline" component="h2" color="text.secondary">{t('inactive.title')}</Typography>
        <Button size="small" onClick={() => setShown(!shown)} aria-expanded={shown}>
          {shown ? t('inactive.hide') : t('inactive.show', { count: inactive.length })}
        </Button>
      </Box>
      {shown && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 1.5 }}>
          {inactive.map(s => <InactiveStationCard key={s.id} station={s} />)}
        </Box>
      )}
    </Box>
  )
}

function InactiveStationCard({ station }: { station: Station }) {
  const { t } = useTranslation()
  const summary = useApi<PlaysSummary>('/stats/summary', { station: station.id })
  const data = summary.data

  return (
    <Paper component="article" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Typography variant="h3" component="h3" sx={{ fontSize: 14 }}>
        <Link to={stationPath(station)}>{station.name}</Link>
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {!data ? '…'
          : data.plays === 0 ? t('inactive.noPlays')
          : <>
            {t('inactive.history', { plays: t('count.plays', { count: data.plays }), tracks: t('count.tracks', { count: data.tracks }) })}<br />
            {t('inactive.range', { from: formatDay(data.first_played), to: formatDay(data.last_played) })}
          </>}
      </Typography>
    </Paper>
  )
}
