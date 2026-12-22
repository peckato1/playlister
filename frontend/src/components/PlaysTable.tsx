import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { loadError, Params, useApi } from '../hooks/useApi';
import { formatDate } from '../i18n/format';
import { Paginated, TrackPlayed } from '../model';
import { stationPath } from '../paths';
import { DAY_FORMAT } from '../time';

interface Props {
  resource: string;  // of the paginated plays, with optional since, until, station and category parameters
  showTrack?: boolean;
  params?: Params;  // e.g. the period
  text?: string;  // of the period, e.g. 'of all time'
}

/**
 * The plays, newest first; the time links to the station's playlist at that time. The copies of a broadcast shared by
 * several stations are dimmed, the statistics of several stations count them once.
 */
export default function PlaysTable({ resource, showTrack = false, params = {}, text }: Props) {
  const { t } = useTranslation()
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
      title={t('played.title')}
      subtitle={total !== undefined && (text
        ? t('played.subtitle', { times: t('count.times', { count: total }), period: text })
        : t('played.subtitleAll', { times: t('count.times', { count: total }) }))}
      updating={played.isPlaceholderData}
      error={loadError(played)}
    >
      {played.isLoading ? <Loading /> : played.data?.data.length === 0 ? (
        <Typography color="text.secondary">{text ? t('played.notPlayed', { period: text }) : t('played.notYet')}</Typography>
      ) : (
        <>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: '25%' }}>{t('played.when')}</TableCell>
                  {showTrack && <TableCell>{t('played.track')}</TableCell>}
                  <TableCell>{t('played.station')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {played.data?.data.map(p => {
                  const start = dayjs(p.start)
                  return (
                    <TableRow key={`${p.start}-${p.station.id}-${p.track.id}`} sx={{ opacity: p.simulcast ? 0.6 : 1 }}>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Link to={`${stationPath(p.station)}?day=${start.format(DAY_FORMAT)}&at=${start.format('HH:mm')}`}>
                          {formatDate(start, 'dayTime')}
                        </Link>
                      </TableCell>
                      {showTrack && <TableCell><TrackName track={p.track} /></TableCell>}
                      <TableCell>
                        <Link to={stationPath(p.station)}>{p.station.name}</Link>
                        {p.simulcast && (
                          <Typography component="span" variant="caption" color="text.secondary" title={t('played.simulcastHint')}
                            sx={{ ml: 1, whiteSpace: 'nowrap', cursor: 'help' }}>
                            {t('played.simulcast')}
                          </Typography>
                        )}
                      </TableCell>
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
