import dayjs from 'dayjs';
import Link from './Link';
import StatTiles from './StatTiles';
import { useApi } from '../hooks/useApi';
import { InterpretPlays, PlaysSummary, TrackPlays } from '../model';

function plays(n: number) {
  return `${n.toLocaleString()} ${n === 1 ? 'play' : 'plays'}`
}

/** Headline numbers of all stations: the last 24 hours and the most played of the last 7 days */
export default function QuickStats() {
  // rounded so that the parameters, and hence the cache key, stay stable for a while; then they refetch
  const now = dayjs().startOf('minute')
  const dayAgo = now.subtract(now.minute() % 5, 'minute').subtract(24, 'hour').toISOString()
  const weekAgo = now.startOf('hour').subtract(7, 'day').toISOString()

  const day = useApi<PlaysSummary>('/stats/summary', { since: dayAgo }, { keepPrevious: true })
  const track = useApi<TrackPlays[]>('/stats/top-tracks', { since: weekAgo, limit: 1 }, { keepPrevious: true })
  const interpret = useApi<InterpretPlays[]>('/stats/top-interprets', { since: weekAgo, limit: 1 }, { keepPrevious: true })
  const topTrack = track.data?.[0]
  const topInterpret = interpret.data?.[0]

  return (
    <StatTiles tiles={[
      { label: 'Plays in the last 24 hours', value: day.data?.plays },
      { label: 'Different tracks in the last 24 hours', value: day.data?.tracks },
      {
        label: 'Most played track, last 7 days',
        small: true,
        value: track.data && (topTrack ? <Link to={`/tracks/${topTrack.track.id}`}>{topTrack.track.name}</Link> : '–'),
        caption: topTrack && <>
          <Link to={`/interprets/${topTrack.track.interpret.id}`}>{topTrack.track.interpret.name}</Link> · {plays(topTrack.plays)}
        </>,
      },
      {
        label: 'Most played interpret, last 7 days',
        small: true,
        value: interpret.data && (topInterpret ? <Link to={`/interprets/${topInterpret.interpret.id}`}>{topInterpret.interpret.name}</Link> : '–'),
        caption: topInterpret && <>{plays(topInterpret.plays)} · <Link to="/charts?period=week">all charts</Link></>,
      },
    ]} />
  )
}
