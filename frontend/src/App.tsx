import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import { BASE_PATH } from './config';
import Footer from './components/layout/Footer';
import Header from './components/layout/Header';

import NowPlaying from './pages/NowPlaying';
import Station from './pages/Station';
import Stations from './pages/Stations';
import Interpret from './pages/Interpret';
import Track from './pages/Track';
import Charts from './pages/Charts';

function App() {
  // all of the pages render again when the language changes, also the parts formatting without the hook
  useTranslation()
  return (
    <BrowserRouter basename={BASE_PATH}>
      {/* the footer at the bottom of the window also when the page is short */}
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Header />
        <Container component="main" maxWidth="lg" sx={{ pt: 3, pb: 8 }}>
          <Routes>
            <Route path="/" element={<NowPlaying />} />
            <Route path="/stations" element={<Stations />} />
            {/* the slug of the name after the id, see paths.ts; also without it, as the former links */}
            <Route path="/stations/:stationId" element={<Station view="playlist" />} />
            <Route path="/stations/:stationId/charts" element={<Station view="charts" />} />
            <Route path="/stations/:stationId/:slug" element={<Station view="playlist" />} />
            <Route path="/stations/:stationId/:slug/charts" element={<Station view="charts" />} />
            {/* also the slug of the name, and the former tabs, e.g. /tracks/1/stats */}
            <Route path="/interprets/:interpretId/*" element={<Interpret />} />
            <Route path="/tracks/:trackId/*" element={<Track />} />
            <Route path="/charts" element={<Charts />} />
            {/* the lists of interprets and tracks were replaced by the search */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Container>
        <Footer />
      </Box>
    </BrowserRouter>
  )
}

export default App
