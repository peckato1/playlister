import { useLayoutEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import Loading from './Loading';
import StationSelect from './StationSelect';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';

export interface MonthPlays {
  month: string; // YYYY-MM
  plays: number;
}

const HEIGHT = 240
const MARGIN = { top: 12, right: 8, bottom: 40, left: 40 }
const MAX_BAR_WIDTH = 24
const BAR_RADIUS = 4
const MIN_LABEL_SPACING = 44 // px between month labels

function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1]
  const rough = max / 4
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map(f => f * magnitude).find(s => s >= rough && s >= 1) ?? 1
  const ticks = []
  for (let t = 0; t < max + step; t += step) ticks.push(t)
  return ticks
}

// bar with rounded data end and square baseline
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(BAR_RADIUS, w / 2, h)
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(entries => setWidth(entries[0].contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

function formatMonth(month: string) {
  return dayjs(`${month}-01`).format('MMMM YYYY')
}

function Chart({ data }: { data: MonthPlays[] }) {
  const theme = useTheme()
  const [ref, width] = useWidth()
  const [hovered, setHovered] = useState<number | null>(null)

  const ticks = niceTicks(Math.max(...data.map(d => d.plays)))
  const yMax = ticks[ticks.length - 1]
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const band = data.length ? plotWidth / data.length : 0
  const barWidth = Math.max(1, Math.min(MAX_BAR_WIDTH, band - 2))
  const labelEvery = Math.max(1, Math.ceil(MIN_LABEL_SPACING / band))
  const y = (v: number) => MARGIN.top + plotHeight - (v / yMax) * plotHeight

  const textStyle = { fill: theme.palette.text.secondary, fontSize: 12, fontFamily: theme.typography.fontFamily }
  const hoveredEntry = hovered !== null ? data[hovered] : null

  return (
    <Box ref={ref} sx={{ position: 'relative', width: '100%' }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label="Plays per month" onMouseLeave={() => setHovered(null)}>
          {ticks.map(t => (
            <g key={t}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} stroke={theme.palette.divider} strokeWidth={1} />
              <text x={MARGIN.left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" style={textStyle}>
                {t.toLocaleString()}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const x = MARGIN.left + i * band
            const month = dayjs(`${d.month}-01`)
            const showLabel = i % labelEvery === 0
            const showYear = showLabel && (i === 0 || month.month() < labelEvery)
            return (
              <g key={d.month}>
                {d.plays > 0 && (
                  <path
                    d={barPath(x + (band - barWidth) / 2, y(d.plays), barWidth, y(0) - y(d.plays))}
                    fill={theme.palette.primary.main}
                    opacity={hovered === null || hovered === i ? 1 : 0.5}
                  />
                )}
                {showLabel && (
                  <text x={x + band / 2} y={HEIGHT - MARGIN.bottom + 16} textAnchor="middle" style={textStyle}>
                    {month.format('MMM')}
                  </text>
                )}
                {showYear && (
                  <text x={x + band / 2} y={HEIGHT - MARGIN.bottom + 32} textAnchor="middle" style={textStyle}>
                    {month.format('YYYY')}
                  </text>
                )}
                {/* hit target: the whole band, taller than the bar */}
                <rect
                  x={x} y={MARGIN.top} width={band} height={plotHeight} fill="transparent"
                  onMouseEnter={() => setHovered(i)}
                />
              </g>
            )
          })}
        </svg>
      )}

      {hoveredEntry && hovered !== null && (
        <Paper
          variant="elevation"
          elevation={3}
          sx={{
            position: 'absolute',
            top: 0,
            left: Math.max(75, Math.min(MARGIN.left + (hovered + 0.5) * band, width - 75)),
            transform: 'translateX(-50%)',
            px: 1.5, py: 0.75,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <Typography variant="caption" color="text.secondary" component="div">{formatMonth(hoveredEntry.month)}</Typography>
          <Typography variant="body2" component="div" sx={{ fontWeight: 600 }}>
            {hoveredEntry.plays.toLocaleString()} {hoveredEntry.plays === 1 ? 'play' : 'plays'}
          </Typography>
        </Paper>
      )}
    </Box>
  )
}

function DataTable({ data }: { data: MonthPlays[] }) {
  return (
    <TableContainer sx={{ maxHeight: HEIGHT + 120 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>Month</TableCell>
            <TableCell align="right">Plays</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {[...data].reverse().map(d => (
            <TableRow key={d.month}>
              <TableCell>{formatMonth(d.month)}</TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{d.plays.toLocaleString()}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

interface Props {
  resource: string;  // of the plays by month, with an optional station parameter
}

/** Plays per month as a chart or a table, of all stations or one */
export default function PlaysPerMonth({ resource }: Props) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [station, setStation] = useState<number | ''>('')
  const months = useApi<MonthPlays[]>(resource, { station: station === '' ? undefined : station }, { keepPrevious: true })
  const data = months.data ?? []

  return (
    <Section
      title="Plays per month"
      subtitle="Months in Prague time"
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <StationSelect value={station} onChange={setStation} size="small" />
          <ToggleButtonGroup value={view} exclusive size="small" aria-label="View" onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="chart">Chart</ToggleButton>
            <ToggleButton value="table">Table</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      }
    >
      {months.isLoading ? <Loading /> : data.length === 0
        ? <Typography color="text.secondary">Not played{station === '' ? '' : ' on this station'}.</Typography>
        : view === 'chart' ? <Chart data={data} /> : <DataTable data={data} />}
    </Section>
  )
}
