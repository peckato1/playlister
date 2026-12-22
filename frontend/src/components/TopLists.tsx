import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import TrackName from './TrackName';
import Section from './layout/Section';
import { loadError, useApi } from '../hooks/useApi';
import i18n from '../i18n';
import { formatNumber } from '../i18n/format';
import { InterpretPlays, Paginated, TrackPlays, TrendingTrack } from '../model';
import { interpretPath } from '../paths';
import { PageFilter } from '../pageFilter';
import { StationChoice, onStations, stationParams } from '../stations';

const LIMIT = 50
const SHORT = 10  // rows shown until the table is expanded

interface Row {
  key: number;
  name: React.ReactNode;
  plays: number;
  extra?: React.ReactNode;  // in the last column
}

interface TopTableProps {
  id?: string;
  title: string;
  column: string;  // heading of the names
  subtitle?: React.ReactNode;
  extraColumn?: string;  // heading of the last column, if the rows have it
  empty?: string;
  rows?: Row[];
  isLoading: boolean;
  updating?: boolean;  // the rows are of the former parameters until the new ones come
  error?: unknown;
}

function TopTable({ id, title, column, subtitle, extraColumn, empty = i18n.t('charts.empty'), rows, isLoading, updating, error }: TopTableProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? rows : rows?.slice(0, SHORT)

  return (
    <Section id={id} title={title} subtitle={subtitle} updating={updating} error={error}>
      {isLoading ? <Loading /> : rows?.length === 0 ? (
        <Typography color="text.secondary">{empty}</Typography>
      ) : (
        <>
          <TableContainer sx={{ '& .MuiTableCell-root': { px: { xs: 1, sm: 2 } } }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell align="right" sx={{ width: '3em' }}>#</TableCell>
                  <TableCell>{column}</TableCell>
                  <TableCell align="right" sx={{ width: '5em' }}>{t('charts.plays')}</TableCell>
                  {extraColumn && <TableCell align="right" sx={{ width: '5em' }}>{extraColumn}</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {shown?.map((row, i) => (
                  <TableRow key={row.key}>
                    <TableCell align="right" sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell align="right">{formatNumber(row.plays)}</TableCell>
                    {extraColumn && <TableCell align="right" sx={{ color: 'text.secondary' }}>{row.extra}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {rows && rows.length > SHORT && (
            <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ alignSelf: 'flex-start' }}>
              {t('charts.showTop', { count: expanded ? SHORT : rows.length })}
            </Button>
          )}
        </>
      )}
    </Section>
  )
}

/** The most played tracks and interprets in the period of the filter, of its stations unless of the given ones */
export default function TopLists({ filter, station = filter.station }: { filter: PageFilter, station?: StationChoice }) {
  const { t } = useTranslation()
  const { since, until } = filter.params
  const params = useMemo(() => ({ limit: LIMIT, since, until, ...stationParams(station) }), [since, until, station])
  // the rolling periods have a text of their own, the others are compared with as long a period before them
  const trendingSubtitle = filter.choice === 'week' || filter.choice === 'month' || filter.choice === 'year' ? filter.choice : 'other'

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
        title={t('charts.tracks')}
        column={t('charts.track')}
        isLoading={tracks.isLoading}
        updating={tracks.isPlaceholderData}
        error={loadError(tracks)}
        rows={tracks.data?.map(e => ({ key: e.track.id, plays: e.plays, name: <TrackName track={e.track} interpret={e.track.interpret} /> }))}
      />
      <TopTable
        title={t('charts.interprets')}
        column={t('charts.interpret')}
        isLoading={interprets.isLoading}
        updating={interprets.isPlaceholderData}
        error={loadError(interprets)}
        rows={interprets.data?.map(e => ({
          key: e.interpret.id, plays: e.plays,
          name: <Box component="span" sx={{ fontWeight: 600 }}><Link to={interpretPath(e.interpret)}>{e.interpret.name}</Link></Box>,
        }))}
      />
      {params.since !== undefined && (
        <TopTable
          id="new-tracks"
          title={t('charts.newTracks')}
          column={t('charts.track')}
          subtitle={newTotal !== undefined && t('charts.newSubtitle', {
            tracks: t('count.tracks', { count: newTotal }),
            where: [onStations(station), filter.text].filter(Boolean).join(' '),
          })}
          empty={t('charts.noNew')}
          isLoading={newTracks.isLoading}
          updating={newTracks.isPlaceholderData}
          error={loadError(newTracks)}
          rows={newTracks.data?.data.map(e => ({ key: e.track.id, plays: e.plays, name: <TrackName track={e.track} interpret={e.track.interpret} /> }))}
        />
      )}
      {params.since !== undefined && (
        <TopTable
          title={t('charts.trending')}
          column={t('charts.track')}
          subtitle={t(`charts.trendingSubtitle.${trendingSubtitle}`)}
          extraColumn={t('charts.rise')}
          empty={t('charts.noTrending')}
          isLoading={trending.isLoading}
          updating={trending.isPlaceholderData}
          error={loadError(trending)}
          rows={trending.data?.map(e => ({
            key: e.track.id, plays: e.plays, name: <TrackName track={e.track} interpret={e.track.interpret} />,
            extra: e.previous_plays === 0 ? t('charts.new') : `+${formatNumber(e.plays - e.previous_plays)}`,
          }))}
        />
      )}
    </Box>
  )
}
