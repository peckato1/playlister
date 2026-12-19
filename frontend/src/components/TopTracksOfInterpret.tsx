import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Loading from './Loading';
import TrackName from './TrackName';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { TrackPlays } from '../model';

const COLLAPSED = 10

/** The interpret's tracks by the number of plays, with bars relative to the most played */
export default function TopTracksOfInterpret({ interpretId, tracks }: { interpretId: string, tracks?: number }) {
  const [expanded, setExpanded] = useState(false)
  const top = useApi<TrackPlays[]>('/stats/top-tracks', { interpret: interpretId, limit: expanded ? 500 : COLLAPSED },
    { keepPrevious: true })
  const max = top.data?.[0]?.plays ?? 1

  return (
    <Section
      title="Most played tracks"
      action={tracks !== undefined && tracks > COLLAPSED && (
        <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ minHeight: 36 }}>
          {expanded ? `Show top ${COLLAPSED}` : `Show all ${tracks} tracks`}
        </Button>
      )}
    >
      {top.isLoading ? <Loading /> : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="right" sx={{ width: '3em' }}>#</TableCell>
                <TableCell sx={{ width: '55%' }}>Track</TableCell>
                <TableCell>Plays</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {top.data?.map((e, i) => (
                <TableRow key={e.track.id}>
                  <TableCell align="right" sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                  <TableCell><TrackName track={e.track} /></TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                      <Box sx={{ flex: '0 1 220px', minWidth: 0 }}>
                        <Box sx={{ height: 8, width: `${(e.plays / max) * 100}%`, minWidth: 2, bgcolor: 'primary.main', borderRadius: 1 }} />
                      </Box>
                      <span>{e.plays.toLocaleString()}</span>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Section>
  )
}
