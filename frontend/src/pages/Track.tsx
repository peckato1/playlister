import { useParams } from 'react-router';
import dayjs from 'dayjs';
import Link from '../components/Link';
import MusicServiceLinks from '../components/MusicServiceLinks';
import PlaysOverTime from '../components/PlaysOverTime';
import PlaysTable from '../components/PlaysTable';
import StationBars from '../components/StationBars';
import StatTiles from '../components/StatTiles';
import { summaryTiles } from '../components/summaryTiles';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { useApi } from '../hooks/useApi';
import { PlaysSummary, Track } from '../model';

export default function TrackPage() {
  const { trackId } = useParams()
  const track = useApi<Track>(`/tracks/${trackId}`)
  const summary = useApi<PlaysSummary>(`/tracks/${trackId}/summary`)
  const interpret = track.data?.interpret

  return (
    <Page>
      <PageHeader
        breadcrumbs={interpret && [{ label: interpret.name, to: `/interprets/${interpret.id}` }, { label: track.data!.name }]}
        kind="Track"
        title={track.data?.name ?? ' '}
        meta={interpret && <>by <Link to={`/interprets/${interpret.id}`} sx={{ fontWeight: 600, color: 'text.primary' }}>{interpret.name}</Link></>}
        actions={track.data && <MusicServiceLinks interpret={track.data.interpret.name} track={track.data.name} />}
      />
      <StatTiles tiles={summaryTiles(summary.data, 'stations')} />
      <PlaysOverTime
        resource={`/tracks/${trackId}/plays`}
        firstYear={summary.data?.first_played ? dayjs(summary.data.first_played).year() : undefined}
      />
      <StationBars resource={`/tracks/${trackId}/plays-by-station`} />
      <PlaysTable resource={`/tracks/${trackId}/played`} />
    </Page>
  )
}
