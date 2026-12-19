import { useState } from 'react';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Loading from './Loading';
import { MonthChart, MonthPlays, MonthTable } from './PlaysByMonthChart';
import { DayPlays, DayTable, Heatmap, Range } from './PlaysPerDay';
import StationSelect from './StationSelect';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { usePlaysFilter } from '../playsFilter';

interface Props {
  resource: string;  // of the plays, without the -by-day or -by-month suffix
  firstYear?: number;  // of the first play, for the choice of years
}

function rangeOf(period: string): Range {
  if (period === 'last') {
    const last = dayjs().startOf('day')
    return { first: last.subtract(364, 'day'), last }
  }
  const first = dayjs(`${period}-01-01`)
  return { first, last: first.endOf('year').startOf('day') }
}

function plural(n: number, word: string) {
  return `${n.toLocaleString()} ${n === 1 ? word : `${word}s`}`
}

/** Plays per day of a period as a calendar heatmap, or per month of all time as bars; either also as a table */
export default function PlaysOverTime({ resource, firstYear }: Props) {
  const [scale, setScale] = useState<'day' | 'month'>('day')
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [period, setPeriod] = useState('last')  // or a year, of the days
  const [station, setStation] = useState<number | ''>('')
  const range = rangeOf(period)
  const stationParam = station === '' ? undefined : station
  // a click on a day or a month shows its plays in the table of the page
  const { filter, show } = usePlaysFilter()
  const showDay = (day: string) => show({ day }, station)
  const showMonth = (month: string) => show({ month }, station)

  const days = useApi<DayPlays[]>(`${resource}-by-day`, {
    since: range.first.toISOString(),
    until: range.last.add(1, 'day').toISOString(),
    station: stationParam,
  }, { keepPrevious: true, enabled: scale === 'day' })
  const months = useApi<MonthPlays[]>(`${resource}-by-month`, { station: stationParam },
    { keepPrevious: true, enabled: scale === 'month' })

  const current = scale === 'day' ? days : months
  const dayData = days.data ?? []
  const monthData = months.data ?? []
  const total = dayData.reduce((sum, d) => sum + d.plays, 0)

  const thisYear = dayjs().year()
  const years = []
  for (let year = thisYear; year >= (firstYear ?? thisYear); year--) years.push(year)

  let subtitle
  if (scale === 'month') subtitle = 'Months in Prague time'
  else if (days.data) subtitle = total === 0 ? 'Not played in this period' : `${plural(total, 'play')} on ${plural(dayData.length, 'day')}`

  let body
  if (current.isLoading) body = <Loading />
  else if (scale === 'day') {
    body = view === 'chart' ? <Heatmap data={dayData} range={range} selected={filter.day} onSelect={showDay} />
      : dayData.length === 0 ? <Typography color="text.secondary">Not played in this period.</Typography>
      : <DayTable data={dayData} onSelect={showDay} />
  } else {
    body = monthData.length === 0 ? <Typography color="text.secondary">Not played{station === '' ? '' : ' on this station'}.</Typography>
      : view === 'chart' ? <MonthChart data={monthData} selected={filter.month} onSelect={showMonth} />
      : <MonthTable data={monthData} onSelect={showMonth} />
  }

  return (
    <Section
      title="Plays over time"
      subtitle={subtitle}
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <ToggleButtonGroup value={scale} exclusive size="small" aria-label="Plays per" onChange={(_, v) => v && setScale(v)}>
            <ToggleButton value="day">Per day</ToggleButton>
            <ToggleButton value="month">Per month</ToggleButton>
          </ToggleButtonGroup>
          {scale === 'day' && (
            <TextField select size="small" label="Period" value={period} onChange={e => setPeriod(e.target.value)}
              sx={{ minWidth: 160 }}>
              <MenuItem value="last">Last 365 days</MenuItem>
              {years.map(year => <MenuItem key={year} value={String(year)}>{year}</MenuItem>)}
            </TextField>
          )}
          <StationSelect value={station} onChange={setStation} size="small" />
          <ToggleButtonGroup value={view} exclusive size="small" aria-label="View" onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="chart">Chart</ToggleButton>
            <ToggleButton value="table">Table</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      }
    >
      <Box sx={{ opacity: current.isPlaceholderData ? 0.6 : 1 }}>{body}</Box>
    </Section>
  )
}
