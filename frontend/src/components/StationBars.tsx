import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Link from './Link';
import Loading from './Loading';
import Section from './layout/Section';
import { loadError, Params, useApi } from '../hooks/useApi';
import i18n from '../i18n';
import { formatNumber } from '../i18n/format';
import { StationPlays } from '../model';
import { stationPath } from '../paths';

const SHORT = 6  // stations shown until expanded, with the button about as tall as the hour grid next to it

interface Props {
  resource: string;  // of the plays by station
  params?: Params;  // e.g. the period
  text?: string;  // of the period, e.g. 'of all time', which is the default
}

/** Plays on each station as bars, the most first; the values are labeled, so the bars need no axis */
export default function StationBars({ resource, params = {}, text = i18n.t('periods.all.text') }: Props) {
  const { t } = useTranslation()
  const stations = useApi<StationPlays[]>(resource, params, { keepPrevious: true })
  const [expanded, setExpanded] = useState(false)
  const data = stations.data ?? []
  const shown = expanded ? data : data.slice(0, SHORT)
  const max = Math.max(1, ...data.map(d => d.plays))
  const total = data.reduce((sum, d) => sum + d.plays, 0)

  return (
    <Section title={t('stationBars.title')} subtitle={t('stationBars.subtitle', { period: text })} updating={stations.isPlaceholderData} error={loadError(stations)}>
      {stations.isLoading ? <Loading /> : data.length === 0 ? (
        <Typography color="text.secondary">{t('stationBars.notPlayed', { period: text })}</Typography>
      ) : (
        <Box component="ol" sx={{
          m: 0, p: 0, listStyle: 'none', display: 'grid', alignItems: 'center',
          gridTemplateColumns: 'minmax(8em, max-content) 1fr max-content', columnGap: 1.5, rowGap: 0.75,
        }}>
          {shown.map(d => (
            <Box component="li" key={d.station.id} sx={{ display: 'contents' }}
              title={t('stationBars.share', {
                station: d.station.name, plays: t('count.plays', { count: d.plays }), percent: Math.round(d.plays / total * 100),
              })}>
              <Typography variant="body2" noWrap><Link to={stationPath(d.station)}>{d.station.name}</Link></Typography>
              <Box sx={{ height: 12 }}>
                <Box sx={{
                  height: '100%', width: `${d.plays / max * 100}%`, minWidth: 2,
                  bgcolor: 'primary.main', borderRadius: '0 4px 4px 0',
                }} />
              </Box>
              <Typography variant="body2" sx={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(d.plays)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
      {data.length > SHORT && (
        <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ alignSelf: 'flex-start', mt: 'auto' }}>
          {expanded ? t('stationBars.showTop', { count: SHORT }) : t('stationBars.showAll', { count: data.length })}
        </Button>
      )}
    </Section>
  )
}
