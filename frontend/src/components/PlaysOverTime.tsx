import { useState } from 'react';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Loading from './Loading';
import { MonthChart, MonthPlays, MonthTable } from './PlaysByMonthChart';
import { DayPlays, DayTable, Heatmap, Range } from './PlaysPerDay';
import Section from './layout/Section';
import { useApi } from '../hooks/useApi';
import { PageFilter } from '../pageFilter';
import { onStations, stationParams } from '../stations';

interface Props {
  resource: string;  // of the plays, without the -by-day or -by-month suffix
  filter: PageFilter;
}

/** The days of the heatmap: the calendar year of chosen dates, otherwise the last 365 days */
function heatmapRange(filter: PageFilter): Range {
  const end = filter.to ?? filter.from
  if (end) {
    const first = dayjs(end).startOf('year')
    return { first, last: first.endOf('year').startOf('day') }
  }
  const last = dayjs().startOf('day')
  return { first: last.subtract(364, 'day'), last }
}

function plural(n: number, word: string) {
  return `${n.toLocaleString()} ${n === 1 ? word : `${word}s`}`
}

/**
 * Plays per day of a year as a calendar heatmap, or per month of all time as bars; either also as a table. Of the
 * stations of the page, and an overview of its period: a short period is highlighted, a click on a day or a month
 * sets the period of the page.
 */
export default function PlaysOverTime({ resource, filter }: Props) {
  const [scale, setScale] = useState<'day' | 'month'>('day')
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const range = heatmapRange(filter)
  const stations = stationParams(filter.station)

  const days = useApi<DayPlays[]>(`${resource}-by-day`, {
    since: range.first.toISOString(),
    until: range.last.add(1, 'day').toISOString(),
    ...stations,
  }, { keepPrevious: true, enabled: scale === 'day' })
  const months = useApi<MonthPlays[]>(`${resource}-by-month`, stations, { keepPrevious: true, enabled: scale === 'month' })

  const current = scale === 'day' ? days : months
  const dayData = days.data ?? []
  const monthData = months.data ?? []
  const total = dayData.reduce((sum, d) => sum + d.plays, 0)
  const rangeText = filter.from || filter.to ? `in ${range.first.year()}` : 'in the last 365 days'
  // a month is highlighted when the period has some of its days
  const isMonthHighlighted = (month: string) => {
    const first = dayjs(`${month}-01`)
    for (let day = first; day.isBefore(first.add(1, 'month')); day = day.add(1, 'day')) {
      if (filter.isHighlighted(day.format('YYYY-MM-DD'))) return true
    }
    return false
  }

  let subtitle
  if (scale === 'month') subtitle = 'All months, in Prague time'
  else if (days.data) subtitle = total === 0 ? `Not played ${rangeText}` : `${plural(total, 'play')} on ${plural(dayData.length, 'day')} ${rangeText}`

  let body
  if (current.isLoading) body = <Loading />
  else if (scale === 'day') {
    body = view === 'chart' ? <Heatmap data={dayData} range={range} isSelected={filter.isHighlighted} onSelect={filter.showDay} />
      : dayData.length === 0 ? <Typography color="text.secondary">Not played {rangeText}.</Typography>
      : <DayTable data={dayData} onSelect={filter.showDay} />
  } else {
    body = monthData.length === 0 ? <Typography color="text.secondary">Not played {onStations(filter.station)}.</Typography>
      : view === 'chart' ? <MonthChart data={monthData} isSelected={isMonthHighlighted} onSelect={filter.showMonth} />
      : <MonthTable data={monthData} onSelect={filter.showMonth} />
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
          <ToggleButtonGroup value={view} exclusive size="small" aria-label="View" onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="chart">Chart</ToggleButton>
            <ToggleButton value="table">Table</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      }
    >
      <Box sx={{ opacity: current.isPlaceholderData ? 0.6 : 1 }}>{body}</Box>
      {(scale === 'day' ? dayData.length : monthData.length) > 0 && view === 'chart' && (
        <Typography variant="caption" color="text.secondary">Click a {scale} to show only it on the whole page.</Typography>
      )}
    </Section>
  )
}
