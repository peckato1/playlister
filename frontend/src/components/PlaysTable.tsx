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
import TrackName from './TrackName';
import Section from './layout/Section';
import { Params, useApi } from '../hooks/useApi';
import { Paginated, TrackPlayed } from '../model';
import { DAY_FORMAT } from '../time';

interface Props {
  resource: string;  // of the paginated plays, with optional since, until, station and category parameters
  showTrack?: boolean;
  params?: Params;  // e.g. the period
  text?: string;  // of the period, e.g. 'of all time'
}

/** The plays, newest first; the time links to the station's playlist at that time */
export default function PlaysTable({ resource, showTrack = false, params = {}, text }: Props) {
  // back to the first page when the period or stations change
  const filterKey = JSON.stringify(params)
  const [paging, setPaging] = useState({ key: filterKey, page: 0 })
  const page = paging.key === filterKey ? paging.page : 0
  const setPage = (value: number) => setPaging({ key: filterKey, page: value })
  const [pageSize, setPageSize] = useState(25)

  const played = useApi<Paginated<TrackPlayed>>(resource, { ...params, page: page + 1, limit: pageSize, sort: '-start' },
    { keepPrevious: true })
  const total = played.data?.pagination.total

  return (
    <Section
      title="Played"
      subtitle={total !== undefined && `${total.toLocaleString()} ${total === 1 ? 'time' : 'times'}${text ? ` ${text}` : ''}, newest first`}
    >
      {played.isLoading ? <Loading /> : played.data?.data.length === 0 ? (
        <Typography color="text.secondary">Not played{text ? ` ${text}` : ' yet'}.</Typography>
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
