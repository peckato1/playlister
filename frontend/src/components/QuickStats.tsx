import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Link from './Link';
import StatTiles from './StatTiles';
import { loadError, useApi } from '../hooks/useApi';
import { formatNumber } from '../i18n/format';
import { InterpretPlays, Paginated, PlaysSummary, TrackPlays } from '../model';
import { interpretPath, trackPath } from '../paths';

/** Headline numbers of all stations: the last 24 hours, the most played and the new tracks of the last 7 days */
export default function QuickStats() {
  const { t } = useTranslation()
  const plays = (count: number) => t('count.plays', { count })
  // rounded so that the parameters, and hence the cache key, stay stable for a while; then they refetch
  const now = dayjs().startOf('minute')
  const dayAgo = now.subtract(now.minute() % 5, 'minute').subtract(24, 'hour').toISOString()
  const weekAgo = now.startOf('hour').subtract(7, 'day').toISOString()

  const day = useApi<PlaysSummary>('/stats/summary', { since: dayAgo }, { keepPrevious: true })
  const track = useApi<TrackPlays[]>('/stats/top-tracks', { since: weekAgo, limit: 1 }, { keepPrevious: true })
  const interpret = useApi<InterpretPlays[]>('/stats/top-interprets', { since: weekAgo, limit: 1 }, { keepPrevious: true })
  const newTracks = useApi<Paginated<TrackPlays>>('/stats/new-tracks', { since: weekAgo, limit: 1 }, { keepPrevious: true })
  const topTrack = track.data?.[0]
  const topNew = newTracks.data?.data[0]
  const topInterpret = interpret.data?.[0]

  return (
    <StatTiles tiles={[
      { key: 'plays', label: t('quickStats.plays'), value: day.data?.plays },
      { key: 'tracks', label: t('quickStats.tracks'), value: day.data?.tracks },
      {
        key: 'topTrack',
        label: t('quickStats.topTrack'),
        small: true,
        value: track.data && (topTrack ? <Link to={trackPath(topTrack.track)}>{topTrack.track.name}</Link> : '–'),
        caption: topTrack && <>
          <Link to={interpretPath(topTrack.track.interpret)}>{topTrack.track.interpret.name}</Link> · {plays(topTrack.plays)}
        </>,
      },
      {
        key: 'topInterpret',
        label: t('quickStats.topInterpret'),
        small: true,
        value: interpret.data && (topInterpret ? <Link to={interpretPath(topInterpret.interpret)}>{topInterpret.interpret.name}</Link> : '–'),
        caption: topInterpret && <>{plays(topInterpret.plays)} · <Link to="/charts?period=week">{t('quickStats.allCharts')}</Link></>,
      },
      {
        key: 'newTracks',
        label: t('quickStats.newTracks'),
        value: newTracks.data && <Link to="/charts?period=week#new-tracks">{formatNumber(newTracks.data.pagination.total)}</Link>,
        caption: topNew && <>
          {t('quickStats.mostPlayed')} <Link to={trackPath(topNew.track)}>{topNew.track.name}</Link> · {plays(topNew.plays)}
          {' · '}<Link to="/charts?period=week#new-tracks">{t('quickStats.allOfThem')}</Link>
        </>,
      },
    ]} error={[day, track, interpret, newTracks].some(q => loadError(q))} />
  )
}
