import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import HourGrid from '../components/HourGrid';
import MusicServiceLinks from '../components/MusicServiceLinks';
import NotFound from '../components/NotFound';
import PlaysOverTime from '../components/PlaysOverTime';
import PageFilterBar from '../components/PageFilterBar';
import PlaysTable from '../components/PlaysTable';
import StationBars from '../components/StationBars';
import StatTiles from '../components/StatTiles';
import TopTracksOfInterpret from '../components/TopTracksOfInterpret';
import { summaryTiles } from '../components/summaryTiles';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { isNotFound, loadError, useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Interpret, PlaysSummary } from '../model';
import { interpretPath, useCanonicalPath } from '../paths';
import { LinkSearch, usePageFilter } from '../pageFilter';

export default function InterpretPage() {
  const { t } = useTranslation()
  const { interpretId } = useParams()
  const interpret = useApi<Interpret>(`/interprets/${interpretId}`)
  const filter = usePageFilter()
  const debut = useApi<PlaysSummary>(`/interprets/${interpretId}/summary`)  // of all the plays
  const summary = useApi<PlaysSummary>(`/interprets/${interpretId}/summary`, filter.params, { keepPrevious: true })
  const all = debut.data
  useCanonicalPath(interpret.data && String(interpret.data.id) === interpretId ? interpretPath(interpret.data) : undefined)
  const missing = isNotFound(loadError(interpret))
  useDocumentTitle(missing ? t('errors.noInterpret') : interpret.data?.name)
  if (missing) return <NotFound kind={t('interpret.kind')} title={t('errors.noInterpret')} />

  return (
    <LinkSearch value={filter.linkSearch()}>
      <Page>
        <PageHeader
          kind={t('interpret.kind')}
          title={interpret.data?.name ?? ' '}
          meta={all && t('interpret.meta', { tracks: t('count.tracks', { count: all.tracks }), stations: t('count.stations', { count: all.stations }) })}
          actions={interpret.data && <MusicServiceLinks interpret={interpret.data.name} />}
        />
        <PageFilterBar filter={filter} firstYear={all?.first_played ? dayjs(all.first_played).year() : undefined} />
        <StatTiles tiles={summaryTiles(summary.data, 'tracks', all, !!(filter.since || filter.until))}
          updating={summary.isPlaceholderData} error={!!loadError(summary)} />
        <PlaysOverTime resource={`/interprets/${interpretId}/plays`} filter={filter} />
        {/* of the same height, the stations collapsed to about that of the hour grid */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'stretch' }}>
          <StationBars resource={`/interprets/${interpretId}/plays-by-station`} params={filter.params} text={filter.text} />
          <HourGrid resource={`/interprets/${interpretId}/plays-by-hour`} params={filter.params}
            subtitle={t('hours.subtitle', { period: filter.text })} />
        </Box>
        <TopTracksOfInterpret interpretId={interpretId!} tracks={summary.data?.tracks} params={filter.params} text={filter.text} />
        <PlaysTable resource={`/interprets/${interpretId}/played`} showTrack params={filter.params} text={filter.text} />
      </Page>
    </LinkSearch>
  )
}
