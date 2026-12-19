import { useParams } from 'react-router';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import HourGrid from '../components/HourGrid';
import MusicServiceLinks from '../components/MusicServiceLinks';
import PlaysOverTime from '../components/PlaysOverTime';
import PlaysTable from '../components/PlaysTable';
import StationBars from '../components/StationBars';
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
      <PlaysOverTime
        resource={`/interprets/${interpretId}/plays`}
        firstYear={summary.data?.first_played ? dayjs(summary.data.first_played).year() : undefined}
      />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
        <StationBars resource={`/interprets/${interpretId}/plays-by-station`} />
        <HourGrid resource={`/interprets/${interpretId}/plays-by-hour`} />
      </Box>
      <TopTracksOfInterpret interpretId={interpretId!} tracks={s?.tracks} />
      <PlaysTable resource={`/interprets/${interpretId}/played`} showTrack />
    </Page>
  )
}
