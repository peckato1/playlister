import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import RadioOutlined from '@mui/icons-material/RadioOutlined';
import DayPicker from '../components/DayPicker';
import ExternalLinkChip from '../components/ExternalLinkChip';
import HourGrid from '../components/HourGrid';
import Loading from '../components/Loading';
import OnAirBadge from '../components/OnAirBadge';
import StationProfile from '../components/StationProfile';
import TimeJump from '../components/TimeJump';
import NotFound from '../components/NotFound';
import PageFilterBar from '../components/PageFilterBar';
import TopLists from '../components/TopLists';
import TrackName from '../components/TrackName';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import Section from '../components/layout/Section';
import { isNotFound, loadError, useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDate } from '../i18n/format';
import { Paginated, Station, StationNow, TrackPlayed } from '../model';
import { LinkSearch, usePageFilter } from '../pageFilter';
import { stationPath, useCanonicalPath } from '../paths';
import { DAY_FORMAT, formatTime, parseTime } from '../time';

const GAP_WARNING = 10  // minutes since the track started, after which something else may have been on air

function NowLine({ now }: { now: StationNow }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
      <OnAirBadge status={now.status} since={now.since ? formatDate(now.since, 'time') : undefined} />
      {now.status === 'music' && now.track_name && (
        <span>
          <TrackName
            track={{ id: now.track?.id, name: now.track_name }}
            interpret={{ id: now.interpret?.id, name: now.interpret_name ?? '' }}
          />
        </span>
      )}
    </Box>
  )
}

interface Row {
  key: string;
  time: string;
  track: { id?: number, name: string };
  interpret: { id?: number, name: string };
  onAir?: boolean;
  pending?: boolean;  // on air but not in the stored playlist yet
  hit?: boolean;
}

function PlaylistRow({ row, at }: { row: Row, at: string }) {
  const { t } = useTranslation()
  return (
    <Box id={`play-${row.key}`} sx={{
      display: 'flex', alignItems: 'center', gap: 1.5, px: 1, py: 1.25,
      borderBottom: 1, borderColor: '#F0F0EC',
      ...(row.hit && { bgcolor: 'primary.light', boxShadow: 'inset 3px 0 0 var(--mui-palette-primary-main)' }),
    }}>
      <Box sx={{ width: 48, flex: 'none', fontSize: 14, color: 'text.secondary' }}>{row.time}</Box>
      <Box sx={{ flex: '1 1 auto', minWidth: 0, fontSize: 15 }}>
        <TrackName track={row.track} interpret={row.interpret} />
      </Box>
      {row.onAir && (
        <Typography variant="caption" sx={{ fontWeight: 600, color: 'onAir.dark', whiteSpace: 'nowrap' }}>
          {row.pending ? t('station.pending') : t('station.onAir')}
        </Typography>
      )}
      {row.hit && (
        <Typography variant="caption" sx={{ fontWeight: 600, color: 'primary.main', whiteSpace: 'nowrap' }}>
          {t('station.playingAt', { time: at })}
        </Typography>
      )}
    </Box>
  )
}

function Playlist({ stationId, now }: { stationId: string, now?: StationNow }) {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const today = dayjs().format(DAY_FORMAT)
  const day = searchParams.get('day') ?? today
  const isToday = day === today
  const at = searchParams.get('at') ? parseTime(searchParams.get('at')!) : null

  const setParams = (changes: Record<string, string | null>) => setSearchParams(params => {
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key)
      else params.set(key, value)
    }
    return params
  }, { replace: true })

  const dayStart = dayjs(day).startOf('day')
  const played = useApi<Paginated<TrackPlayed>>(`/stations/${stationId}/played`, {
    query: `start>=${dayStart.toISOString()};start<${dayStart.add(1, 'day').toISOString()}`,
    sort: '-start',
    limit: 1000,
  }, { refetchInterval: isToday ? 60_000 : undefined })

  const plays = played.data?.data ?? []
  const rows: Row[] = plays.map(p => ({
    key: `${p.start}-${p.track.id}`,
    time: formatDate(p.start, 'time'),
    track: p.track,
    interpret: p.track.interpret,
  }))

  // what is on air now, also when the daemon has not stored it yet
  const nowData = now
  if (isToday && nowData?.status === 'music' && nowData.track_name) {
    const latest = plays[0]
    if (latest && nowData.track?.id === latest.track.id) {
      rows[0].onAir = true
    } else if (!latest || !nowData.since || dayjs(nowData.since).isAfter(latest.start)) {
      rows.unshift({
        key: 'now',
        time: nowData.since ? formatDate(nowData.since, 'time') : '',
        track: { id: nowData.track?.id, name: nowData.track_name },
        interpret: { id: nowData.interpret?.id, name: nowData.interpret_name ?? '' },
        onAir: true,
        pending: true,
      })
    }
  }

  // the track playing at the time: the last one that started before it
  const atTime = at === null ? null : dayStart.add(at, 'minute')
  const hitIndex = atTime === null ? -1 : plays.findIndex(p => !dayjs(p.start).isAfter(atTime))
  const hit = hitIndex >= 0 ? plays[hitIndex] : undefined
  const hitKey = hit ? `${hit.start}-${hit.track.id}` : undefined
  for (const row of rows) row.hit = row.key === hitKey

  useEffect(() => {
    if (hitKey) document.getElementById(`play-${hitKey}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [hitKey])

  let message = t('station.hint')
  if (atTime !== null && !played.isLoading) {
    const label = formatTime(at!)
    if (atTime.isAfter(dayjs())) {
      message = t('station.notYet', { time: label })
    } else if (hit) {
      const minutes = atTime.diff(dayjs(hit.start), 'minute')
      message = t('station.at', {
        time: label, track: hit.track.name, interpret: hit.track.interpret.name, start: formatDate(hit.start, 'time'),
      })
      if (minutes > GAP_WARNING) message += t('station.gap', { minutes: t('count.minutes', { count: minutes }) })
    } else {
      message = t('station.nothingBefore', { time: label })
    }
  }

  // grouped by the hour
  const groups: { hour: string, rows: Row[] }[] = []
  for (const row of rows) {
    const hour = `${row.time.slice(0, 2)}:00`
    if (groups.length === 0 || groups[groups.length - 1].hour !== hour) groups.push({ hour, rows: [] })
    groups[groups.length - 1].rows.push(row)
  }

  return (
    <>
      <Paper sx={{ p: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px 24px' }}>
        <DayPicker value={day} onChange={value => setParams({ day: value === today ? null : value })} />
        <TimeJump value={at} onChange={value => setParams({ at: value === null ? null : formatTime(value) })} />
        <Typography role="status" variant="body2" color="text.secondary" sx={{ flex: '1 1 260px', alignSelf: 'center' }}>
          {message}
        </Typography>
      </Paper>

      <Section
        title={isToday ? t('station.today') : t('station.playlistOf', { day: formatDate(day, 'weekdayDay') })}
        subtitle={played.data && t('count.tracks', { count: played.data.pagination.total })}
        error={loadError(played)}
      >
        {played.isLoading && <Loading />}
        {played.data && rows.length === 0 && (
          <Typography color="text.secondary">{t('station.noTracks')}</Typography>
        )}
        <Box>
          {groups.map(group => (
            <Box key={group.hour} component="section" aria-label={group.hour}>
              <Typography variant="h3" sx={{
                fontSize: 13, color: 'text.secondary', pt: 1.75, pb: 0.75, borderBottom: 1, borderColor: '#ECECE7',
              }}>
                {group.hour}
              </Typography>
              {group.rows.map(row => <PlaylistRow key={row.key} row={row} at={at === null ? '' : formatTime(at)} />)}
            </Box>
          ))}
        </Box>
      </Section>
    </>
  )
}

const VIEWS = [
  { view: 'playlist', label: 'station.playlist', path: '' },
  { view: 'charts', label: 'station.stats', path: '/charts' },  // like the charts of all stations
] as const

function ViewSwitch({ path, view }: { path: string, view: 'playlist' | 'charts' }) {
  const { t } = useTranslation()
  return (
    <Box component="nav" aria-label={t('station.views')} sx={{ display: 'flex', gap: 0.5, bgcolor: '#EBEBE6', p: 0.5, borderRadius: 2.5 }}>
      {VIEWS.map(v => (
        <Button
          key={v.view}
          component={RouterLink}
          to={`${path}${v.path}`}
          aria-current={v.view === view ? 'page' : undefined}
          sx={{
            minHeight: 36, px: 1.75, borderRadius: 2,
            ...(v.view === view
              ? { bgcolor: 'background.paper', color: 'text.primary', boxShadow: '0 1px 2px rgba(21, 23, 28, 0.08)' }
              : { color: 'text.secondary', fontWeight: 500 }),
          }}
        >
          {t(v.label)}
        </Button>
      ))}
    </Box>
  )
}

function MostPlayed({ stationId }: { stationId: string }) {
  const { t } = useTranslation()
  const filter = usePageFilter('month')
  return (
    <>
      <PageFilterBar filter={filter} stations={false} />
      <StationProfile station={Number(stationId)} filter={filter} />
      <HourGrid
        resource={`/stations/${stationId}/plays-by-hour`}
        params={{ since: filter.params.since, until: filter.params.until }}
        title={t('station.whenMusic')}
        subtitle={t('hours.averageSubtitle', { period: filter.text })}
      />
      {/* the period only, the pages of the tracks and interprets show all stations */}
      <LinkSearch value={filter.linkSearch(false)}>
        <TopLists filter={filter} station={Number(stationId)} />
      </LinkSearch>
    </>
  )
}

export default function StationPage({ view }: { view: 'playlist' | 'charts' }) {
  const { t } = useTranslation()
  const { stationId } = useParams()
  const station = useApi<Station>(`/stations/${stationId}`)
  const now = useApi<StationNow>(`/stations/${stationId}/now`, {}, { refetchInterval: 15_000, enabled: station.data?.active })
  const path = station.data && String(station.data.id) === stationId ? stationPath(station.data) : undefined
  useCanonicalPath(path && `${path}${VIEWS.find(v => v.view === view)!.path}`)
  const missing = isNotFound(loadError(station))
  useDocumentTitle(missing ? t('errors.noStation') : station.data && (view === 'charts' ? `${station.data.name}: ${t('station.stats')}` : station.data.name))
  if (missing) return <NotFound kind={t('station.kind')} title={t('errors.noStation')} />

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: t('nav.stations'), to: '/stations' }, { label: station.data?.name ?? '' }]}
        kind={t('station.kind')}
        title={station.data?.name ?? ' '}
        meta={now.data && <NowLine now={now.data} />}
        actions={<>
          {station.data?.url && (
            <ExternalLinkChip href={station.data.url} icon={<RadioOutlined aria-hidden sx={{ fontSize: 16 }} />}>
              {new URL(station.data.url).host}
            </ExternalLinkChip>
          )}
          <ViewSwitch path={path ?? `/stations/${stationId}`} view={view} />
        </>}
      />
      {view === 'playlist' ? <Playlist stationId={stationId!} now={now.data} /> : <MostPlayed stationId={stationId!} />}
    </Page>
  )
}
