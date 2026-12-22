import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Loading from './Loading';
import TrackName from './TrackName';
import Section from './layout/Section';
import { loadError, Params, useApi } from '../hooks/useApi';
import { formatNumber } from '../i18n/format';
import { TrackPlays } from '../model';

const COLLAPSED = 10

interface Props {
  interpretId: string;
  tracks?: number;  // played in the period
  params?: Params;  // e.g. the period
  text?: string;  // of the period, e.g. 'of all time'
}

/** The interpret's tracks by the number of plays, with bars relative to the most played */
export default function TopTracksOfInterpret({ interpretId, tracks, params = {}, text }: Props) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const top = useApi<TrackPlays[]>('/stats/top-tracks', { ...params, interpret: interpretId, limit: expanded ? 500 : COLLAPSED },
    { keepPrevious: true })
  const max = top.data?.[0]?.plays ?? 1

  return (
    <Section
      title={t('interpret.topTitle')}
      subtitle={text && t('interpret.topSubtitle', { period: text })}
      updating={top.isPlaceholderData}
      error={loadError(top)}
      action={tracks !== undefined && tracks > COLLAPSED && (
        <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ minHeight: 36 }}>
          {expanded ? t('interpret.showTop', { count: COLLAPSED }) : t('interpret.showAll', { count: tracks })}
        </Button>
      )}
    >
      {top.isLoading ? <Loading /> : top.data?.length === 0 ? <Typography color="text.secondary">{t('interpret.notPlayed', { period: text })}</Typography> : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="right" sx={{ width: '3em' }}>#</TableCell>
                <TableCell sx={{ width: '55%' }}>{t('interpret.track')}</TableCell>
                <TableCell>{t('interpret.plays')}</TableCell>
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
                      <span>{formatNumber(e.plays)}</span>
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
