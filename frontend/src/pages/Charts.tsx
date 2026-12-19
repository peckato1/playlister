import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import Grid from '@mui/material/Grid2';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Link from '../components/Link';
import Loading from '../components/Loading';
import { useApiQuery } from '../hooks/useApiQuery';
import { Interpret, Station, Track } from '../model';

const PERIODS = {
  week: { label: '7 days', days: 7 },
  month: { label: '30 days', days: 30 },
  year: { label: 'Year', days: 365 },
  all: { label: 'All time', days: undefined },
}
type Period = keyof typeof PERIODS

const LIMIT = 50

interface Row {
  key: number;
  name: React.ReactNode;
  plays: number;
}

function TopTable({ title, rows, isLoading }: { title: string, rows?: Row[], isLoading: boolean }) {
  return (
    <>
      <Typography variant="h5" component="h3" sx={{ mb: 1 }}>{title}</Typography>
      {isLoading ? <Loading /> : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="right">#</TableCell>
                <TableCell>Name</TableCell>
                <TableCell align="right">Plays</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows?.length === 0 && (
                <TableRow><TableCell colSpan={3}>Nothing played in this period</TableCell></TableRow>
              )}
              {rows?.map((row, i) => (
                <TableRow key={row.key}>
                  <TableCell align="right" sx={{ width: '3em' }}>{i + 1}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{row.plays}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  )
}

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

  const stations = useApiQuery({ resource: '/stations', params: { limit: 500 } })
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

        <TextField
          select
          size="small"
          label="Station"
          value={station}
          onChange={e => setStation(e.target.value === '' ? '' : Number(e.target.value))}
          sx={{ minWidth: 240 }}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
        >
          <MenuItem value="">All stations</MenuItem>
          {(stations.query.data?.data as Station[] | undefined)?.map(s => (
            <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
          ))}
        </TextField>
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
