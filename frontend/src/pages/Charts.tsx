import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import Grid from '@mui/material/Grid2';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Link from '../components/Link';
import StationSelect from '../components/StationSelect';
import TopTable from '../components/TopTable';
import { useApiQuery } from '../hooks/useApiQuery';
import { Interpret, Track } from '../model';

const PERIODS = {
  week: { label: '7 days', days: 7 },
  month: { label: '30 days', days: 30 },
  year: { label: 'Year', days: 365 },
  all: { label: 'All time', days: undefined },
}
type Period = keyof typeof PERIODS

const LIMIT = 50

export default function Page() {
  const [period, setPeriod] = useState<Period>('month')
  const [station, setStation] = useState<number | ''>('')

  // rounded so that the query parameters, and hence the cache key, stay stable for a while
  const params = useMemo(() => {
    const days = PERIODS[period].days
    return {
      limit: LIMIT,
      ...(days ? { since: dayjs().startOf('hour').subtract(days, 'day').toISOString() } : {}),
      ...(station !== '' ? { station } : {}),
    }
  }, [period, station])

  const topTracks = useApiQuery({ resource: '/stats/top-tracks', params })
  const topInterprets = useApiQuery({ resource: '/stats/top-interprets', params })

  const trackRows = (topTracks.query.data as { track: Track, plays: number }[] | undefined)?.map(e => ({
    key: e.track.id,
    plays: e.plays,
    name: <>
      <Link to={`/tracks/${e.track.id}`}>{e.track.name}</Link>
      <Typography component="span" variant="inherit" color="text.secondary">
        {' · '}
        <Link to={`/interprets/${e.track.interpret.id}`}>{e.track.interpret.name}</Link>
      </Typography>
    </>,
  }))
  const interpretRows = (topInterprets.query.data as { interpret: Interpret, plays: number }[] | undefined)?.map(e => ({
    key: e.interpret.id,
    plays: e.plays,
    name: <Link to={`/interprets/${e.interpret.id}`}>{e.interpret.name}</Link>,
  }))

  return (
    <>
      <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
        Charts
      </Typography>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <ToggleButtonGroup
          value={period}
          exclusive
          size="small"
          onChange={(_, value) => value && setPeriod(value)}
        >
          {Object.entries(PERIODS).map(([key, { label }]) => (
            <ToggleButton key={key} value={key}>{label}</ToggleButton>
          ))}
        </ToggleButtonGroup>

        <StationSelect value={station} onChange={setStation} />
      </Stack>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <TopTable title="Tracks" rows={trackRows} isLoading={topTracks.query.isLoading} />
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <TopTable title="Interprets" rows={interpretRows} isLoading={topInterprets.query.isLoading} />
        </Grid>
      </Grid>
    </>
  )
}
