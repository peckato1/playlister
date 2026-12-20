import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
import { InterpretPlays, Paginated, TrackPlays, TrendingTrack } from '../model';
import { Period, PERIODS, sinceOf } from '../period';
import { StationChoice, onStations, stationParams } from '../stations';

const LIMIT = 50
const SHORT = 10  // rows shown until the table is expanded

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
  extra?: React.ReactNode;  // in the last column
}

interface TopTableProps {
  id?: string;
  title: string;
  column?: string;  // heading of the names, by default the title without its plural
  subtitle?: React.ReactNode;
  extraColumn?: string;  // heading of the last column, if the rows have it
  empty?: string;
  rows?: Row[];
  isLoading: boolean;
}

function TopTable({ id, title, column, subtitle, extraColumn, empty = 'Nothing played in this period.', rows, isLoading }: TopTableProps) {
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? rows : rows?.slice(0, SHORT)

  return (
    <Section id={id} title={title} subtitle={subtitle}>
      {isLoading ? <Loading /> : rows?.length === 0 ? (
        <Typography color="text.secondary">{empty}</Typography>
      ) : (
        <>
          <TableContainer sx={{ '& .MuiTableCell-root': { px: { xs: 1, sm: 2 } } }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell align="right" sx={{ width: '3em' }}>#</TableCell>
                  <TableCell>{column ?? title.replace(/s$/, '')}</TableCell>
                  <TableCell align="right" sx={{ width: '5em' }}>Plays</TableCell>
                  {extraColumn && <TableCell align="right" sx={{ width: '5em' }}>{extraColumn}</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {shown?.map((row, i) => (
                  <TableRow key={row.key}>
                    <TableCell align="right" sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell align="right">{row.plays.toLocaleString()}</TableCell>
                    {extraColumn && <TableCell align="right" sx={{ color: 'text.secondary' }}>{row.extra}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {rows && rows.length > SHORT && (
            <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ alignSelf: 'flex-start' }}>
              {expanded ? `Show top ${SHORT}` : `Show top ${rows.length}`}
            </Button>
          )}
        </>
      )}
    </Section>
  )
}

/** The most played tracks and interprets in the period, of all stations, a category or one */
export default function TopLists({ period, station = '' }: { period: Period, station?: StationChoice }) {
  const params = useMemo(() => ({ limit: LIMIT, since: sinceOf(period), ...stationParams(station) }), [period, station])

  const tracks = useApi<TrackPlays[]>('/stats/top-tracks', params, { keepPrevious: true })
  const interprets = useApi<InterpretPlays[]>('/stats/top-interprets', params, { keepPrevious: true })
  // of all time every track is new
  const newTracks = useApi<Paginated<TrackPlays>>('/stats/new-tracks', params, { keepPrevious: true, enabled: params.since !== undefined })
  const newTotal = newTracks.data?.pagination.total
  const trending = useApi<TrendingTrack[]>('/stats/trending', params, { keepPrevious: true, enabled: params.since !== undefined })

  // a link to the new tracks, e.g. from the home page, scrolls to them once they are there
  const { hash } = useLocation()
  const newLoaded = newTracks.data !== undefined
  useEffect(() => {
    if (hash === '#new-tracks' && newLoaded) document.getElementById('new-tracks')?.scrollIntoView()
  }, [hash, newLoaded])

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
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
      {params.since !== undefined && (
        <TopTable
          id="new-tracks"
          title="New tracks"
          column="Track"
          subtitle={newTotal !== undefined && [`${newTotal.toLocaleString()} first played`, onStations(station), PERIODS[period].text].filter(Boolean).join(' ')
            + ', the most played first'}
          empty="No new tracks in this period."
          isLoading={newTracks.isLoading}
          rows={newTracks.data?.data.map(e => ({ key: e.track.id, plays: e.plays, name: <TrackName track={e.track} interpret={e.track.interpret} /> }))}
        />
      )}
      {params.since !== undefined && (
        <TopTable
          title="Trending"
          column="Track"
          subtitle={`The biggest rise against the ${PERIODS[period].label.toLowerCase()} before`}
          extraColumn="Rise"
          empty="Nothing played more than in the period before."
          isLoading={trending.isLoading}
          rows={trending.data?.map(e => ({
            key: e.track.id, plays: e.plays, name: <TrackName track={e.track} interpret={e.track.interpret} />,
            extra: e.previous_plays === 0 ? 'new' : `+${(e.plays - e.previous_plays).toLocaleString()}`,
          }))}
        />
      )}
    </Box>
  )
}
