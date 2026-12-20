import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import InactiveStations from '../components/InactiveStations';
import Loading from '../components/Loading';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import QuickStats from '../components/QuickStats';
import StationCard from '../components/StationCard';
import { useApi } from '../hooks/useApi';
import { StationNow } from '../model';
import { CATEGORIES } from '../stations';

const REFRESH = 15  // seconds, as long as the server caches it

export default function NowPlaying() {
  const [searchParams, setSearchParams] = useSearchParams()
  const onlyMusic = searchParams.get('only') === 'music'
  const now = useApi<StationNow[]>('/now', {}, { refetchInterval: REFRESH * 1000 })

  const stations = (now.data ?? []).filter(s => !onlyMusic || s.status === 'music')
  const groups = [
    ...CATEGORIES,
    // categories the UI does not know yet
    ...[...new Set(stations.map(s => s.station.category))]
      .filter(c => !CATEGORIES.some(g => g.category === c))
      .map(c => ({ category: c, title: c })),
  ]

  return (
    <Page>
      <PageHeader
        title="Now playing"
        meta={`Live from Český rozhlas, refreshed every ${REFRESH} seconds`
          + (now.dataUpdatedAt ? ` · updated ${dayjs(now.dataUpdatedAt).format('HH:mm:ss')}` : '')}
        actions={
          <FormControlLabel
            label="Only stations playing music"
            control={<Checkbox checked={onlyMusic} onChange={e => setSearchParams(e.target.checked ? { only: 'music' } : {}, { replace: true })} />}
          />
        }
      />

      <QuickStats />

      {now.isLoading && <Loading />}
      {now.isError && <Typography color="text.secondary">Could not load what is playing, retrying.</Typography>}
      {now.data && stations.length === 0 && <Typography color="text.secondary">No station is playing music right now.</Typography>}

      {groups.map(group => {
        const items = stations.filter(s => s.station.category === group.category)
        if (items.length === 0) return null
        return (
          <Box component="section" key={group.category} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Typography variant="overline" component="h2" color="text.secondary">{group.title}</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 1.5 }}>
              {items.map(s => <StationCard key={s.station.id} now={s} />)}
            </Box>
          </Box>
        )
      })}

      {/* they play nothing */}
      {!onlyMusic && <InactiveStations />}
    </Page>
  )
}
