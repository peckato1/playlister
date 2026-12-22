import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import HeatLegend from './HeatLegend';
import Loading from './Loading';
import Section from './layout/Section';
import { heatColor } from './heatScale';
import { loadError, Params, useApi } from '../hooks/useApi';
import { useWidth } from '../hooks/useWidth';
import i18n from '../i18n';
import { capitalize, formatDate } from '../i18n/format';

interface HourPlays {
  weekday: number;  // 0 is Monday
  hour: number;
  plays: number;
  hours?: number;  // of a station, how many such hours the period has: the plays divided by them are an average
}

/** Of a station the tracks in such an hour on average, to a tenth; else all the plays */
function value(d: HourPlays) {
  return d.hours ? Math.round(d.plays / d.hours * 10) / 10 : d.plays
}

// a Monday, for the names of the weekdays in the language
const MONDAY = dayjs('2024-01-01')
const GAP = 2
const LABELS_LEFT = 34
const LABELS_TOP = 18
const MIN_CELL = 8
const MAX_CELL = 28
const CELL_HEIGHT = 18

function Grid({ data }: { data: HourPlays[] }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const weekdays = Array.from({ length: 7 }, (_, i) => MONDAY.add(i, 'day'))
  const [ref, width] = useWidth()
  const [hovered, setHovered] = useState<{ weekday: number, hour: number, plays: number, x: number, y: number } | null>(null)

  const average = data.length > 0 && data.every(d => d.hours)
  const plays = new Map(data.map(d => [d.weekday * 24 + d.hour, value(d)]))
  const busiest = data.reduce<HourPlays | undefined>((best, d) => !best || value(d) > value(best) ? d : best, undefined)
  const max = busiest ? value(busiest) : 0
  // e.g. '9.4 tracks on average' of a station, '571 plays in total' of a track
  const amount = (count: number) => average
    ? t('heat.average', { tracks: t('count.tracks', { count }) })
    : t('heat.total', { plays: t('count.plays', { count }) })
  const cell = Math.max(MIN_CELL, Math.min(MAX_CELL, Math.floor((width - LABELS_LEFT) / 24) - GAP))
  const step = cell + GAP
  const labelEvery = step >= 20 ? 3 : 6
  const textStyle = { fill: theme.palette.text.secondary, fontSize: 11, fontFamily: theme.typography.fontFamily }

  const cells = []
  for (let weekday = 0; weekday < 7; weekday++) {
    for (let hour = 0; hour < 24; hour++) {
      const count = plays.get(weekday * 24 + hour) ?? 0
      const x = LABELS_LEFT + hour * step
      const y = LABELS_TOP + weekday * (CELL_HEIGHT + GAP)
      cells.push(
        <rect key={`${weekday}-${hour}`} x={x} y={y} width={cell} height={CELL_HEIGHT} rx={2} fill={heatColor(count, max)}
          onMouseEnter={() => setHovered({ weekday, hour, plays: count, x: x + cell / 2, y })} />
      )
    }
  }

  return (
    // the tooltip and the legend outside of the scrolled box, which would clip them
    <Box sx={{ position: 'relative', width: '100%' }}>
      <Box ref={ref} sx={{ width: '100%', overflowX: 'auto' }}>
        {width > 0 && (
          <svg width={LABELS_LEFT + 24 * step} height={LABELS_TOP + 7 * (CELL_HEIGHT + GAP)} role="img"
            aria-label={t('hours.label')} onMouseLeave={() => setHovered(null)}>
            {Array.from({ length: 24 / labelEvery }, (_, i) => i * labelEvery).map(hour => (
              <text key={hour} x={LABELS_LEFT + hour * step} y={LABELS_TOP - 6} style={textStyle}>{hour}</text>
            ))}
            {weekdays.map((day, i) => (
              <text key={i} x={0} y={LABELS_TOP + i * (CELL_HEIGHT + GAP) + CELL_HEIGHT / 2} dominantBaseline="middle" style={textStyle}>
                {capitalize(formatDate(day, 'weekdayShort'))}
              </text>
            ))}
            {cells}
          </svg>
        )}
      </Box>
      {hovered && (
        <Paper variant="elevation" elevation={3} sx={{
          position: 'absolute', left: hovered.x - (ref.current?.scrollLeft ?? 0), top: hovered.y - 8, transform: 'translate(-50%, -100%)',
          px: 1.5, py: 0.75, pointerEvents: 'none', whiteSpace: 'nowrap',
        }}>
          <Typography variant="caption" color="text.secondary" component="div">
            {capitalize(formatDate(weekdays[hovered.weekday], 'weekday'))} {hovered.hour}:00–{hovered.hour + 1}:00
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {hovered.plays === 0 ? t('heat.notPlayed') : amount(hovered.plays)}
          </Typography>
        </Paper>
      )}
      {/* each cell is of all the hours of the period on its weekday and hour, e.g. 52 of a year */}
      <HeatLegend note={busiest && max > 0 ? t('heat.busiestHour', {
        when: `${capitalize(formatDate(weekdays[busiest.weekday], 'weekdayShort'))} ${busiest.hour}–${busiest.hour + 1}`,
        amount: amount(max),
      }) : undefined} />
    </Box>
  )
}

interface Props {
  resource: string;  // of the plays by hour
  params?: Params;  // e.g. the period
  title?: string;
  subtitle?: string;
}

/** Plays per weekday and hour of the day as a grid, in Prague time */
export default function HourGrid({
  resource, params = {}, title = i18n.t('hours.title'), subtitle = i18n.t('hours.subtitle', { period: i18n.t('periods.all.text') }),
}: Props) {
  const { t } = useTranslation()
  const hours = useApi<HourPlays[]>(resource, params, { keepPrevious: true })

  return (
    <Section title={title} subtitle={subtitle} updating={hours.isPlaceholderData} error={loadError(hours)}>
      {hours.isLoading ? <Loading /> : (hours.data ?? []).length === 0
        ? <Typography color="text.secondary">{t('hours.notPlayed')}</Typography>
        : <Grid data={hours.data!} />}
    </Section>
  )
}
