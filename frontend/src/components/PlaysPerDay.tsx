import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import MuiLink from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import HeatLegend from './HeatLegend';
import { NO_PLAYS, heatColor } from './heatScale';
import { useWidth } from '../hooks/useWidth';
import { capitalize, formatDate, formatNumber } from '../i18n/format';
import { DAY_FORMAT } from '../time';

export interface DayPlays {
  day: string;  // YYYY-MM-DD
  plays: number;
}

const GAP = 2
const FADED = 0.3  // opacity of the days outside of the period
const LABELS_LEFT = 30
const LABELS_TOP = 18
const MIN_CELL = 9
const MAX_CELL = 16
// every other row is labeled, so that the labels fit: Monday, Wednesday, Friday and Sunday
const LABELED = [0, 2, 4, 6]

export type Range = { first: dayjs.Dayjs, last: dayjs.Dayjs }  // inclusive days

/** Positions of the days in columns of weeks from Monday, and of the month labels */
function layoutDays(range: Range, firstMonday: dayjs.Dayjs, step: number) {
  const days: { day: dayjs.Dayjs, key: string, x: number, y: number }[] = []
  const months: { key: string, x: number, label: string }[] = []
  for (let day = range.first; !day.isAfter(range.last); day = day.add(1, 'day')) {
    const week = Math.floor(day.diff(firstMonday, 'day') / 7)
    const weekday = (day.day() + 6) % 7
    const key = day.format(DAY_FORMAT)
    days.push({ day, key, x: LABELS_LEFT + week * step, y: LABELS_TOP + weekday * step })
    if (day.date() === 1 || day.isSame(range.first)) {
      // above the first full week of the month
      months.push({ key, x: LABELS_LEFT + (weekday === 0 ? week : week + 1) * step, label: formatDate(day, 'monthShort') })
    }
  }
  return { days, months }
}

interface HeatmapProps {
  data: DayPlays[];
  range: Range;
  inPeriod?: (day: string) => boolean;  // of a day, YYYY-MM-DD; the days outside of the period of the page are faded
  onSelect?: (day: string) => void;  // of a day with plays
}

export function Heatmap({ data, range, inPeriod, onSelect }: HeatmapProps) {
  const { t } = useTranslation()
  const theme = useTheme()
  const [ref, width] = useWidth()
  const [hovered, setHovered] = useState<{ day: dayjs.Dayjs, plays: number, x: number, y: number } | null>(null)

  const plays = new Map(data.map(d => [d.day, d.plays]))
  const max = Math.max(0, ...data.map(d => d.plays))
  const today = dayjs().startOf('day')

  // columns are weeks from Monday
  const firstMonday = range.first.subtract((range.first.day() + 6) % 7, 'day')
  const weeks = Math.ceil((range.last.diff(firstMonday, 'day') + 1) / 7)
  const cell = Math.max(MIN_CELL, Math.min(MAX_CELL, Math.floor((width - LABELS_LEFT) / weeks) - GAP))
  const step = cell + GAP
  const svgWidth = LABELS_LEFT + weeks * step
  const svgHeight = LABELS_TOP + 7 * step

  const { days, months } = layoutDays(range, firstMonday, step)
  // when it does not fit, e.g. on a phone, start at the most recent days
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth
  }, [ref, svgWidth, width])
  const cells = days.map(({ day, key, x, y }) => {
    const count = plays.get(key) ?? 0
    const future = day.isAfter(today)
    return (
      <rect
        key={key} x={x} y={y} width={cell} height={cell} rx={2}
        fill={future ? 'transparent' : heatColor(count, max)}
        stroke={future ? NO_PLAYS : undefined}
        opacity={future || !inPeriod || inPeriod(key) ? 1 : FADED}
        style={onSelect && count > 0 ? { cursor: 'pointer' } : undefined}
        onClick={onSelect && count > 0 ? () => onSelect(key) : undefined}
        onMouseEnter={() => !future && setHovered({ day, plays: count, x: x + cell / 2, y })}
      />
    )
  })

  const textStyle = { fill: theme.palette.text.secondary, fontSize: 11, fontFamily: theme.typography.fontFamily }

  return (
    // the tooltip and the legend outside of the scrolled box, which would clip them
    <Box sx={{ position: 'relative', width: '100%' }}>
      <Box ref={ref} sx={{ width: '100%', overflowX: 'auto' }}>
        {width > 0 && (
          <svg width={svgWidth} height={svgHeight} role="img" onMouseLeave={() => setHovered(null)}
            aria-label={t('heat.daysLabel', { from: formatDate(range.first, 'day'), to: formatDate(range.last, 'day') })}>
            {/* a partial first month gives way to the next one */}
            {months.filter((m, i) => i + 1 >= months.length || months[i + 1].x - m.x >= 3 * step).map(m => (
              <text key={m.key} x={m.x} y={LABELS_TOP - 6} style={textStyle}>{m.label}</text>
            ))}
            {LABELED.map(i => (
              <text key={i} x={0} y={LABELS_TOP + i * step + cell / 2} dominantBaseline="middle" style={textStyle}>
                {capitalize(formatDate(firstMonday.add(i, 'day'), 'weekdayShort'))}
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
          <Typography variant="caption" color="text.secondary" component="div">{formatDate(hovered.day, 'weekdayDay')}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {hovered.plays === 0 ? t('heat.notPlayed') : t('count.plays', { count: hovered.plays })}
          </Typography>
          {onSelect && hovered.plays > 0 && <Typography variant="caption" color="text.secondary">{t('heat.click')}</Typography>}
        </Paper>
      )}
      <HeatLegend note={max > 0 ? t('heat.busiestDay', { plays: t('count.plays', { count: max }) }) : undefined} />
    </Box>
  )
}

export function DayTable({ data, onSelect }: { data: DayPlays[], onSelect?: (day: string) => void }) {
  const { t } = useTranslation()
  return (
    <TableContainer sx={{ maxHeight: 360 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>{t('heat.day')}</TableCell>
            <TableCell align="right">{t('heat.plays')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {[...data].reverse().map(d => (
            <TableRow key={d.day}>
              <TableCell>
                {onSelect
                  ? <MuiLink component="button" color="inherit" onClick={() => onSelect(d.day)}>{formatDate(d.day, 'weekdayDay')}</MuiLink>
                  : formatDate(d.day, 'weekdayDay')}
              </TableCell>
              <TableCell align="right">{formatNumber(d.plays)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
