import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Loading from './Loading';
import { MonthChart, MonthPlays, MonthTable } from './PlaysByMonthChart';
import { DayPlays, DayTable, Heatmap, Range } from './PlaysPerDay';
import Section from './layout/Section';
import { loadError, useApi } from '../hooks/useApi';
import { formatNumber } from '../i18n/format';
import { PageFilter } from '../pageFilter';
import { onStations, stationParams } from '../stations';
import { DAY_FORMAT } from '../time';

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

/**
 * Plays per day of a year as a calendar heatmap, or per month of all time as bars; either also as a table. Of the
 * stations of the page, and an overview of its period: what is outside of it is faded, a click on a day or a month
 * sets the period of the page.
 */
export default function PlaysOverTime({ resource, filter }: Props) {
  const { t } = useTranslation()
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
  const rangeText = filter.from || filter.to ? t('overTime.inYear', { year: range.first.year() }) : t('overTime.lastYear')
  // a month is in the period when some of its days are
  const monthInPeriod = (month: string) => filter.inPeriod(`${month}-01`, dayjs(`${month}-01`).endOf('month').format(DAY_FORMAT))

  let subtitle
  if (scale === 'month') subtitle = t('overTime.allMonths')
  else if (days.data) {
    subtitle = total === 0 ? t('overTime.notPlayed', { when: rangeText }) : t('overTime.total', {
      plays: t('count.plays', { count: total }), days: t('count.days', { count: dayData.length }),
      dayCount: formatNumber(dayData.length), range: rangeText,
    })
  }

  let body
  if (current.isLoading) body = <Loading />
  else if (scale === 'day') {
    body = view === 'chart' ? <Heatmap data={dayData} range={range} inPeriod={filter.inPeriod} onSelect={filter.showDay} />
      : dayData.length === 0 ? <Typography color="text.secondary">{t('overTime.notPlayed', { when: rangeText })}.</Typography>
      : <DayTable data={dayData} onSelect={filter.showDay} />
  } else {
    body = monthData.length === 0 ? <Typography color="text.secondary">{t('overTime.notPlayed', { when: onStations(filter.station) }).trim()}.</Typography>
      : view === 'chart' ? <MonthChart data={monthData} inPeriod={monthInPeriod} onSelect={filter.showMonth} />
      : <MonthTable data={monthData} onSelect={filter.showMonth} />
  }

  return (
    <Section
      title={t('overTime.title')}
      subtitle={subtitle}
      updating={current.isPlaceholderData}
      error={loadError(current)}
      action={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <ToggleButtonGroup value={scale} exclusive size="small" aria-label={t('overTime.scale')} onChange={(_, v) => v && setScale(v)}>
            <ToggleButton value="day">{t('overTime.perDay')}</ToggleButton>
            <ToggleButton value="month">{t('overTime.perMonth')}</ToggleButton>
          </ToggleButtonGroup>
          <ToggleButtonGroup value={view} exclusive size="small" aria-label={t('overTime.view')} onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="chart">{t('overTime.chart')}</ToggleButton>
            <ToggleButton value="table">{t('overTime.table')}</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      }
    >
      {body}
      {(scale === 'day' ? dayData.length : monthData.length) > 0 && view === 'chart' && (
        <Typography variant="caption" color="text.secondary">{scale === 'day' ? t('overTime.clickDay') : t('overTime.clickMonth')}</Typography>
      )}
    </Section>
  )
}
