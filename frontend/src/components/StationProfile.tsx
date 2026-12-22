import { useTranslation } from 'react-i18next';
import StatTiles from './StatTiles';
import { loadError, useApi } from '../hooks/useApi';
import { PlaysSummary, TrackPlays } from '../model';
import { formatNumber } from '../i18n/format';
import { PageFilter } from '../pageFilter';

const TOP = 10

/** How much a station plays and how varied it is, in the period of the filter */
export default function StationProfile({ station, filter }: { station: number, filter: PageFilter }) {
  const { t } = useTranslation()
  const params = { since: filter.params.since, until: filter.params.until, station }
  const summary = useApi<PlaysSummary>('/stats/summary', params, { keepPrevious: true })
  const top = useApi<TrackPlays[]>('/stats/top-tracks', { ...params, limit: TOP }, { keepPrevious: true })

  const s = summary.data
  const topPlays = top.data?.reduce((sum, t) => sum + t.plays, 0)

  return (
    <StatTiles tiles={[
      { key: 'plays', label: t('profile.plays'), value: s?.plays },
      { key: 'tracks', label: t('profile.tracks'), value: s?.tracks },
      {
        key: 'average',
        label: t('profile.average'),
        value: s && (s.tracks ? `${formatNumber(s.plays / s.tracks, { maximumFractionDigits: 1 })}×` : '–'),
        caption: t('profile.averageCaption'),
      },
      {
        key: 'top',
        label: t('profile.top', { count: TOP }),
        value: s && topPlays !== undefined ? (s.plays ? `${Math.round(topPlays / s.plays * 100)} %` : '–') : undefined,
        caption: t('profile.topCaption'),
      },
    ]} updating={summary.isPlaceholderData || top.isPlaceholderData}
      error={!!(loadError(summary) || loadError(top))} />
  )
}
