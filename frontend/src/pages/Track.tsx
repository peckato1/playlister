import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import HourGrid from '../components/HourGrid';
import Link from '../components/Link';
import MusicServiceLinks from '../components/MusicServiceLinks';
import NotFound from '../components/NotFound';
import PlaysOverTime from '../components/PlaysOverTime';
import PageFilterBar from '../components/PageFilterBar';
import PlaysTable from '../components/PlaysTable';
import StationBars from '../components/StationBars';
import StatTiles from '../components/StatTiles';
import { summaryTiles } from '../components/summaryTiles';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { isNotFound, loadError, useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { PlaysSummary, Track } from '../model';
import { interpretPath, trackPath, useCanonicalPath } from '../paths';
import { LinkSearch, usePageFilter } from '../pageFilter';

export default function TrackPage() {
  const { t } = useTranslation()
  const { trackId } = useParams()
  const track = useApi<Track>(`/tracks/${trackId}`)
  const filter = usePageFilter()
  const debut = useApi<PlaysSummary>(`/tracks/${trackId}/summary`)  // of all the plays
  const summary = useApi<PlaysSummary>(`/tracks/${trackId}/summary`, filter.params, { keepPrevious: true })
  const interpret = track.data?.interpret
  useCanonicalPath(track.data && String(track.data.id) === trackId ? trackPath(track.data) : undefined)
  const missing = isNotFound(loadError(track))
  useDocumentTitle(missing ? t('errors.noTrack') : track.data && `${track.data.interpret.name}: ${track.data.name}`)
  if (missing) return <NotFound kind={t('track.kind')} title={t('errors.noTrack')} />

  return (
    <LinkSearch value={filter.linkSearch()}>
      <Page>
        <PageHeader
          breadcrumbs={interpret && [{ label: interpret.name, to: interpretPath(interpret) }, { label: track.data!.name }]}
          kind={t('track.kind')}
          title={track.data?.name ?? ' '}
          meta={interpret && <>{t('track.by')} <Link to={interpretPath(interpret)} sx={{ fontWeight: 600, color: 'text.primary' }}>{interpret.name}</Link></>}
          actions={track.data && <MusicServiceLinks interpret={track.data.interpret.name} track={track.data.name} />}
        />
        <PageFilterBar filter={filter} firstYear={debut.data?.first_played ? dayjs(debut.data.first_played).year() : undefined} />
        <StatTiles tiles={summaryTiles(summary.data, 'stations', debut.data, !!(filter.since || filter.until))}
          updating={summary.isPlaceholderData} error={!!loadError(summary)} />
        <PlaysOverTime resource={`/tracks/${trackId}/plays`} filter={filter} />
        {/* of the same height, the stations collapsed to about that of the hour grid */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'stretch' }}>
          <StationBars resource={`/tracks/${trackId}/plays-by-station`} params={filter.params} text={filter.text} />
          <HourGrid resource={`/tracks/${trackId}/plays-by-hour`} params={filter.params}
            subtitle={t('hours.subtitle', { period: filter.text })} />
        </Box>
        <PlaysTable resource={`/tracks/${trackId}/played`} params={filter.params} text={filter.text} />
      </Page>
    </LinkSearch>
  )
}
