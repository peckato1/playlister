import { useState } from 'react';
import dayjs from 'dayjs';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import StationSelect from './StationSelect';
import TrackName from './TrackName';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { Paginated, TrackPlayed } from '../model';
import { PLAYED_ID, rangeOfFilter, usePlaysFilter } from '../playsFilter';
import { onStations, stationParams } from '../stations';
import { DAY_FORMAT } from '../time';

interface Props {
  resource: string;  // of the paginated plays, with optional since, until, station and category parameters
  showTrack?: boolean;
}

/** The plays, newest first, of all time or of a day or month from the URL; the time links to the station's playlist */
export default function PlaysTable({ resource, showTrack = false }: Props) {
  const { filter, update } = usePlaysFilter()
  const { station } = filter
  const range = rangeOfFilter(filter)

  // back to the first page when the filter changes
  const filterKey = `${filter.day}|${filter.month}|${station}`
  const [paging, setPaging] = useState({ key: filterKey, page: 0 })
  const page = paging.key === filterKey ? paging.page : 0
  const setPage = (value: number) => setPaging({ key: filterKey, page: value })
  const [pageSize, setPageSize] = useState(25)

  const played = useApi<Paginated<TrackPlayed>>(resource, {
    page: page + 1, limit: pageSize, sort: '-start', ...stationParams(station),
    since: range?.since.toISOString(), until: range?.until.toISOString(),
  }, { keepPrevious: true })

  const rangeLabel = filter.day ? dayjs(filter.day).format('ddd D MMM YYYY') : filter.month ? dayjs(`${filter.month}-01`).format('MMMM YYYY') : null
  const rangeText = rangeLabel && `${filter.day ? 'on' : 'in'} ${rangeLabel}`
  const total = played.data?.pagination.total

  return (
    <Section
      id={PLAYED_ID}
      title="Played"
      subtitle={total !== undefined && `${total.toLocaleString()} ${total === 1 ? 'time' : 'times'}${rangeText ? ` ${rangeText}` : ''}, newest first`}
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          {range && rangeLabel && (
            <Chip label={rangeLabel} onDelete={() => update({ day: null, month: null })} aria-label={`Only ${rangeLabel}, remove`} />
          )}
          <StationSelect value={station} onChange={s => update({ station: s }, { replace: true })} size="small" />
        </Box>
      }
    >
      {played.isLoading ? <Loading /> : played.data?.data.length === 0 ? (
        <Typography color="text.secondary">
          {['Not played', onStations(station), rangeText ?? 'yet'].filter(Boolean).join(' ') + '.'}
        </Typography>
      ) : (
        <>
          <TableContainer>
            <Table size="small" sx={{ opacity: played.isPlaceholderData ? 0.6 : 1 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: '25%' }}>When</TableCell>
                  {showTrack && <TableCell>Track</TableCell>}
                  <TableCell>Station</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {played.data?.data.map(p => {
                  const start = dayjs(p.start)
                  return (
                    <TableRow key={`${p.start}-${p.station.id}-${p.track.id}`}>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Link to={`/stations/${p.station.id}?day=${start.format(DAY_FORMAT)}&at=${start.format('HH:mm')}`}>
                          {start.format('ddd D MMM YYYY, HH:mm')}
                        </Link>
                      </TableCell>
                      {showTrack && <TableCell><TrackName track={p.track} /></TableCell>}
                      <TableCell><Link to={`/stations/${p.station.id}`}>{p.station.name}</Link></TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={played.data?.pagination.total ?? 0}
            page={page}
            onPageChange={(_, value) => setPage(value)}
            rowsPerPage={pageSize}
            rowsPerPageOptions={[25, 100, 500]}
            onRowsPerPageChange={e => { setPageSize(Number(e.target.value)); setPage(0) }}
          />
        </>
      )}
    </Section>
  )
}
