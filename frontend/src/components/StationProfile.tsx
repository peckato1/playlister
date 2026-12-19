import StatTiles from './StatTiles';
import { useApi } from '../hooks/useApi';
import { PlaysSummary, TrackPlays } from '../model';
import { Period, PERIODS, sinceOf } from '../period';

const TOP = 10

/** How much a station plays and how varied it is, in the period */
export default function StationProfile({ station, period }: { station: number, period: Period }) {
  const params = { since: sinceOf(period), station }
  const summary = useApi<PlaysSummary>('/stats/summary', params, { keepPrevious: true })
  const top = useApi<TrackPlays[]>('/stats/top-tracks', { ...params, limit: TOP }, { keepPrevious: true })

  const s = summary.data
  const topPlays = top.data?.reduce((sum, t) => sum + t.plays, 0)
  const text = PERIODS[period].text

  return (
    <StatTiles tiles={[
      { label: `Plays ${text}`, value: s?.plays },
      { label: 'Different tracks', value: s?.tracks },
      {
        label: 'Plays of a track on average',
        value: s && (s.tracks ? `${(s.plays / s.tracks).toLocaleString(undefined, { maximumFractionDigits: 1 })}×` : '–'),
        caption: 'the fewer, the more varied',
      },
      {
        label: `The top ${TOP} tracks`,
        value: s && topPlays !== undefined ? (s.plays ? `${Math.round(topPlays / s.plays * 100)} %` : '–') : undefined,
        caption: 'of all plays',
      },
    ]} />
  )
}
