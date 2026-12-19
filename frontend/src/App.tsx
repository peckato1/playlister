import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import Container from '@mui/material/Container';
import { BASE_PATH } from './config';
import Header from './components/layout/Header';

import NowPlaying from './pages/NowPlaying';
import Station from './pages/Station';
import Interpret from './pages/Interpret';
import InterpretTrackList from './pages/InterpretTrackList';
import InterpretPlayed from './pages/InterpretPlayed';
import Track from './pages/Track';
import TrackPlayed from './pages/TrackPlayed';
import Charts from './pages/Charts';
import PlaysStats from './pages/PlaysStats';

function App() {
  return (
    <BrowserRouter basename={BASE_PATH}>
      <Header />
      <Container component="main" maxWidth="lg" sx={{ pt: 3, pb: 8 }}>
        <Routes>
          <Route path="/" element={<NowPlaying />} />
          <Route path="/stations/:stationId" element={<Station />} />
          <Route path="/interprets/:interpretId" element={<Interpret />}>
            <Route index element={<InterpretPlayed />} />
            <Route path="tracks" element={<InterpretTrackList />} />
            <Route path="stats" element={<PlaysStats type="interpret" />} />
          </Route>
          <Route path="/tracks/:trackId" element={<Track />}>
            <Route index element={<TrackPlayed />} />
            <Route path="stats" element={<PlaysStats type="track" />} />
          </Route>
          <Route path="/charts" element={<Charts />} />
          {/* the lists of stations, interprets and tracks were replaced by the home page and the search */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Container>
    </BrowserRouter>
  )
}

export default App
