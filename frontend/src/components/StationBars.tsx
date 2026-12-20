import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import Section from './layout/Section';
import { Params, useApi } from '../hooks/useApi';
import { StationPlays } from '../model';

const SHORT = 6  // stations shown until expanded, with the button about as tall as the hour grid next to it

interface Props {
  resource: string;  // of the plays by station
  params?: Params;  // e.g. the period
  text?: string;  // of the period, e.g. 'of all time'
}

/** Plays on each station as bars, the most first; the values are labeled, so the bars need no axis */
export default function StationBars({ resource, params = {}, text = 'of all time' }: Props) {
  const stations = useApi<StationPlays[]>(resource, params, { keepPrevious: true })
  const [expanded, setExpanded] = useState(false)
  const data = stations.data ?? []
  const shown = expanded ? data : data.slice(0, SHORT)
  const max = Math.max(1, ...data.map(d => d.plays))
  const total = data.reduce((sum, d) => sum + d.plays, 0)

  return (
    <Section title="Stations" subtitle={`Plays on each station ${text}`}>
      {stations.isLoading ? <Loading /> : data.length === 0 ? (
        <Typography color="text.secondary">Not played {text}.</Typography>
      ) : (
        <Box component="ol" sx={{
          m: 0, p: 0, listStyle: 'none', display: 'grid', alignItems: 'center',
          gridTemplateColumns: 'minmax(8em, max-content) 1fr max-content', columnGap: 1.5, rowGap: 0.75,
        }}>
          {shown.map(d => (
            <Box component="li" key={d.station.id} sx={{ display: 'contents' }}
              title={`${d.station.name}: ${d.plays.toLocaleString()} ${d.plays === 1 ? 'play' : 'plays'}, ${Math.round(d.plays / total * 100)} %`}>
              <Typography variant="body2" noWrap><Link to={`/stations/${d.station.id}`}>{d.station.name}</Link></Typography>
              <Box sx={{ height: 12 }}>
                <Box sx={{
                  height: '100%', width: `${d.plays / max * 100}%`, minWidth: 2,
                  bgcolor: 'primary.main', borderRadius: '0 4px 4px 0',
                }} />
              </Box>
              <Typography variant="body2" sx={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {d.plays.toLocaleString()}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
      {data.length > SHORT && (
        <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ alignSelf: 'flex-start', mt: 'auto' }}>
          {expanded ? `Show top ${SHORT}` : `Show all ${data.length} stations`}
        </Button>
      )}
    </Section>
  )
}
