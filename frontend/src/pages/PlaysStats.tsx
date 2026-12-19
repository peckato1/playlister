import { useState } from 'react';
import { useParams } from 'react-router';
import Box from '@mui/material/Box';
import Link from '../components/Link';
import Loading from '../components/Loading';
import PlaysByMonthChart, { MonthPlays } from '../components/PlaysByMonthChart';
import StationSelect from '../components/StationSelect';
import TopTable from '../components/TopTable';
import { useApiQuery } from '../hooks/useApiQuery';
import { Track } from '../model';

function TopTracks({ interpretId, station }: { interpretId: string, station: number | '' }) {
  const params = { interpret: interpretId, limit: 50, ...(station !== '' ? { station } : {}) }
  const apiQuery = useApiQuery({ resource: '/stats/top-tracks', params })

  const rows = (apiQuery.query.data as { track: Track, plays: number }[] | undefined)?.map(e => ({
    key: e.track.id,
    plays: e.plays,
    name: <Link to={`/tracks/${e.track.id}`}>{e.track.name}</Link>,
  }))
  return <TopTable title="Most played tracks" rows={rows} isLoading={apiQuery.query.isLoading} />
}

export default function PlaysStats({ type }: { type: 'track' | 'interpret' }) {
  const { trackId, interpretId } = useParams()
  const [station, setStation] = useState<number | ''>('')

  const resource = type === 'track' ? `/tracks/${trackId}/plays-by-month` : `/interprets/${interpretId}/plays-by-month`
  const apiQuery = useApiQuery({ resource, params: station !== '' ? { station } : {} })

  return (
    <Box sx={{ mt: 2 }}>
      <Box sx={{ mb: 2 }}>
        <StationSelect value={station} onChange={setStation} />
      </Box>

      {apiQuery.query.isLoading ? <Loading /> : <PlaysByMonthChart data={apiQuery.query.data as MonthPlays[]} />}

      {type === 'interpret' && interpretId && (
        <Box sx={{ mt: 4, maxWidth: 800 }}>
          <TopTracks interpretId={interpretId} station={station} />
        </Box>
      )}
    </Box>
  )
}
