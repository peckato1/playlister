import { useMemo } from 'react';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import TrackName from './TrackName';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { InterpretPlays, TrackPlays } from '../model';
import { Period, PERIODS } from '../period';

const LIMIT = 50

export function PeriodToggle({ value, onChange }: { value: Period, onChange: (period: Period) => void }) {
  return (
    <ToggleButtonGroup value={value} exclusive aria-label="Period" onChange={(_, v) => v && onChange(v)}
      sx={{ bgcolor: 'background.paper' }}>
      {Object.entries(PERIODS).map(([key, { label }]) => <ToggleButton key={key} value={key}>{label}</ToggleButton>)}
    </ToggleButtonGroup>
  )
}

interface Row {
  key: number;
  name: React.ReactNode;
  plays: number;
}

function TopTable({ title, rows, isLoading }: { title: string, rows?: Row[], isLoading: boolean }) {
  return (
    <Section title={title}>
      {isLoading ? <Loading /> : rows?.length === 0 ? (
        <Typography color="text.secondary">Nothing played in this period.</Typography>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="right" sx={{ width: '3em' }}>#</TableCell>
                <TableCell>{title.replace(/s$/, '')}</TableCell>
                <TableCell align="right" sx={{ width: '5em' }}>Plays</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows?.map((row, i) => (
                <TableRow key={row.key}>
                  <TableCell align="right" sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell align="right">{row.plays.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Section>
  )
}

/** The most played tracks and interprets in the period, of all stations or one */
export default function TopLists({ period, station }: { period: Period, station?: number }) {
  // rounded so that the parameters, and hence the cache key, stay stable for a while
  const params = useMemo(() => {
    const days = PERIODS[period].days
    return {
      limit: LIMIT,
      since: days ? dayjs().startOf('hour').subtract(days, 'day').toISOString() : undefined,
      station,
    }
  }, [period, station])

  const tracks = useApi<TrackPlays[]>('/stats/top-tracks', params, { keepPrevious: true })
  const interprets = useApi<InterpretPlays[]>('/stats/top-interprets', params, { keepPrevious: true })

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '7fr 5fr' }, gap: 2, alignItems: 'start' }}>
      <TopTable
        title="Tracks"
        isLoading={tracks.isLoading}
        rows={tracks.data?.map(e => ({ key: e.track.id, plays: e.plays, name: <TrackName track={e.track} interpret={e.track.interpret} /> }))}
      />
      <TopTable
        title="Interprets"
        isLoading={interprets.isLoading}
        rows={interprets.data?.map(e => ({
          key: e.interpret.id, plays: e.plays,
          name: <Box component="span" sx={{ fontWeight: 600 }}><Link to={`/interprets/${e.interpret.id}`}>{e.interpret.name}</Link></Box>,
        }))}
      />
    </Box>
  )
}
