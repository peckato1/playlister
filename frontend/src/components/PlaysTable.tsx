import { useState } from 'react';
import dayjs from 'dayjs';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import StationSelect from './StationSelect';
import TrackName from './TrackName';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { Paginated, TrackPlayed } from '../model';
import { DAY_FORMAT } from '../time';

interface Props {
  resource: string;  // of the paginated plays, with an optional station parameter
  showTrack?: boolean;
}

/** The latest plays, newest first; the time links to the station's playlist at that time */
export default function PlaysTable({ resource, showTrack = false }: Props) {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const [station, setStation] = useState<number | ''>('')
  const played = useApi<Paginated<TrackPlayed>>(resource, {
    page: page + 1, limit: pageSize, sort: '-start', station: station === '' ? undefined : station,
  }, { keepPrevious: true })

  return (
    <Section
      title="Played"
      subtitle={played.data && `${played.data.pagination.total.toLocaleString()} times, newest first`}
      action={<StationSelect value={station} onChange={s => { setStation(s); setPage(0) }} size="small" />}
    >
      {played.isLoading ? <Loading /> : played.data?.data.length === 0 ? (
        <Typography color="text.secondary">{station === '' ? 'Not played yet.' : 'Not played on this station.'}</Typography>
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
