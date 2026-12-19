import { useParams } from 'react-router';
import dayjs from 'dayjs';
import MusicServiceLinks from '../components/MusicServiceLinks';
import PlaysPerMonth from '../components/PlaysByMonthChart';
import PlaysPerDay from '../components/PlaysPerDay';
import PlaysTable from '../components/PlaysTable';
import StatTiles from '../components/StatTiles';
import TopTracksOfInterpret from '../components/TopTracksOfInterpret';
import { summaryTiles } from '../components/summaryTiles';
import Page from '../components/layout/Page';
import PageHeader from '../components/layout/PageHeader';
import { useApi } from '../hooks/useApi';
import { Interpret, PlaysSummary } from '../model';

export default function InterpretPage() {
  const { interpretId } = useParams()
  const interpret = useApi<Interpret>(`/interprets/${interpretId}`)
  const summary = useApi<PlaysSummary>(`/interprets/${interpretId}/summary`)
  const s = summary.data

  return (
    <Page>
      <PageHeader
        kind="Interpret"
        title={interpret.data?.name ?? ' '}
        meta={s && `${s.tracks} ${s.tracks === 1 ? 'track' : 'tracks'} played on ${s.stations} ${s.stations === 1 ? 'station' : 'stations'}`}
        actions={interpret.data && <MusicServiceLinks interpret={interpret.data.name} />}
      />
      <StatTiles tiles={summaryTiles(s, 'tracks')} />
      <PlaysPerDay
        resource={`/interprets/${interpretId}/plays-by-day`}
        firstYear={summary.data?.first_played ? dayjs(summary.data.first_played).year() : undefined}
      />
      <PlaysPerMonth resource={`/interprets/${interpretId}/plays-by-month`} />
      <TopTracksOfInterpret interpretId={interpretId!} tracks={s?.tracks} />
      <PlaysTable resource={`/interprets/${interpretId}/played`} showTrack />
    </Page>
  )
}
