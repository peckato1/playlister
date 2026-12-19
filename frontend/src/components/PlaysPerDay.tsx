import { useState } from 'react';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import Loading from './Loading';
import StationSelect from './StationSelect';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { useWidth } from '../hooks/useWidth';
import { DAY_FORMAT } from '../time';

interface DayPlays {
  day: string;  // YYYY-MM-DD
  plays: number;
}

// one hue, light to dark; no plays is a neutral gray so that it is not read as a few
const NO_PLAYS = '#EBEBE6'
const RAMP = ['#C5CBF5', '#8F9AEC', '#5A6AE0', '#2E3DB0']
const GAP = 2
const LABELS_LEFT = 30
const LABELS_TOP = 18
const MIN_CELL = 9
const MAX_CELL = 16
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', '']

/** 0 for no plays, 1 to RAMP.length by the share of the busiest day */
function level(plays: number, max: number) {
  if (plays <= 0) return 0
  if (max <= RAMP.length) return plays
  return Math.max(1, Math.ceil((plays / max) * RAMP.length))
}

type Range = { first: dayjs.Dayjs, last: dayjs.Dayjs }  // inclusive days

function rangeOf(period: string): Range {
  if (period === 'last') {
    const last = dayjs().startOf('day')
    return { first: last.subtract(364, 'day'), last }
  }
  const first = dayjs(`${period}-01-01`)
  return { first, last: first.endOf('year').startOf('day') }
}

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
      months.push({ key, x: LABELS_LEFT + (weekday === 0 ? week : week + 1) * step, label: day.format('MMM') })
    }
  }
  return { days, months }
}

function Heatmap({ data, range }: { data: DayPlays[], range: Range }) {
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
  const cells = days.map(({ day, key, x, y }) => {
    const count = plays.get(key) ?? 0
    const future = day.isAfter(today)
    return (
      <rect
        key={key} x={x} y={y} width={cell} height={cell} rx={2}
        fill={future ? 'transparent' : count === 0 ? NO_PLAYS : RAMP[level(count, max) - 1]}
        stroke={future ? NO_PLAYS : undefined}
        onMouseEnter={() => !future && setHovered({ day, plays: count, x: x + cell / 2, y })}
      />
    )
  })

  const textStyle = { fill: theme.palette.text.secondary, fontSize: 11, fontFamily: theme.typography.fontFamily }

  return (
    <Box ref={ref} sx={{ position: 'relative', width: '100%', overflowX: 'auto' }}>
      {width > 0 && (
        <svg width={svgWidth} height={svgHeight} role="img" onMouseLeave={() => setHovered(null)}
          aria-label={`Plays per day from ${range.first.format('D MMM YYYY')} to ${range.last.format('D MMM YYYY')}, the table view lists them`}>
          {/* a partial first month gives way to the next one */}
          {months.filter((m, i) => i + 1 >= months.length || months[i + 1].x - m.x >= 3 * step).map(m => (
            <text key={m.key} x={m.x} y={LABELS_TOP - 6} style={textStyle}>{m.label}</text>
          ))}
          {WEEKDAYS.map((label, i) => label && (
            <text key={label} x={0} y={LABELS_TOP + i * step + cell / 2} dominantBaseline="middle" style={textStyle}>{label}</text>
          ))}
          {cells}
        </svg>
      )}
      {hovered && (
        <Paper variant="elevation" elevation={3} sx={{
          position: 'absolute', left: hovered.x, top: hovered.y - 8, transform: 'translate(-50%, -100%)',
          px: 1.5, py: 0.75, pointerEvents: 'none', whiteSpace: 'nowrap',
        }}>
          <Typography variant="caption" color="text.secondary" component="div">{hovered.day.format('ddd D MMM YYYY')}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {hovered.plays === 0 ? 'Not played' : `${hovered.plays} ${hovered.plays === 1 ? 'play' : 'plays'}`}
          </Typography>
        </Paper>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1, fontSize: 12, color: 'text.secondary' }}>
        <span>Fewer</span>
        {[NO_PLAYS, ...RAMP].map(color => (
          <Box key={color} sx={{ width: MIN_CELL + 2, height: MIN_CELL + 2, borderRadius: '2px', bgcolor: color }} />
        ))}
        <span>More</span>
        {max > 0 && <span>· busiest day {max} {max === 1 ? 'play' : 'plays'}</span>}
      </Box>
    </Box>
  )
}

function DayTable({ data }: { data: DayPlays[] }) {
  return (
    <TableContainer sx={{ maxHeight: 360 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>Day</TableCell>
            <TableCell align="right">Plays</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {[...data].reverse().map(d => (
            <TableRow key={d.day}>
              <TableCell>{dayjs(d.day).format('ddd D MMM YYYY')}</TableCell>
              <TableCell align="right">{d.plays}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

interface Props {
  resource: string;  // of the plays by day
  firstYear?: number;  // of the first play, for the choice of years
}

/** Plays per day as a calendar heatmap, of the last 365 days or a calendar year */
export default function PlaysPerDay({ resource, firstYear }: Props) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [period, setPeriod] = useState('last')  // or a year
  const [station, setStation] = useState<number | ''>('')
  const range = rangeOf(period)

  const days = useApi<DayPlays[]>(resource, {
    since: range.first.toISOString(),
    until: range.last.add(1, 'day').toISOString(),
    station: station === '' ? undefined : station,
  }, { keepPrevious: true })
  const data = days.data ?? []
  const total = data.reduce((sum, d) => sum + d.plays, 0)

  const thisYear = dayjs().year()
  const years = []
  for (let year = thisYear; year >= (firstYear ?? thisYear); year--) years.push(year)

  return (
    <Section
      title="Plays per day"
      subtitle={days.data && (total === 0 ? 'Not played in this period'
        : `${total.toLocaleString()} ${total === 1 ? 'play' : 'plays'} on ${data.length} ${data.length === 1 ? 'day' : 'days'}`)}
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <TextField select size="small" label="Period" value={period} onChange={e => setPeriod(e.target.value)}
            sx={{ minWidth: 160 }}>
            <MenuItem value="last">Last 365 days</MenuItem>
            {years.map(year => <MenuItem key={year} value={String(year)}>{year}</MenuItem>)}
          </TextField>
          <StationSelect value={station} onChange={setStation} size="small" />
          <ToggleButtonGroup value={view} exclusive size="small" aria-label="View" onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="chart">Chart</ToggleButton>
            <ToggleButton value="table">Table</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      }
    >
      {days.isLoading ? <Loading /> : view === 'chart'
        ? <Box sx={{ opacity: days.isPlaceholderData ? 0.6 : 1 }}><Heatmap data={data} range={range} /></Box>
        : data.length === 0 ? <Typography color="text.secondary">Not played in this period.</Typography> : <DayTable data={data} />}
    </Section>
  )
}
