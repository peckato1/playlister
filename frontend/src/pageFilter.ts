import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import { PERIODS, Period, sinceOf } from './period';
import { StationChoice, parseStationChoice, stationParams } from './stations';
import { DAY_FORMAT } from './time';

/** The choices of the period: a rolling one, a calendar year as `Y2025`, or dates from and to */
export type PeriodChoice = Period | `Y${number}` | 'custom'

export const ROLLING: { choice: Period, label: string }[] = [
  { choice: 'all', label: 'All time' },
  { choice: 'week', label: 'Last 7 days' },
  { choice: 'month', label: 'Last 30 days' },
  { choice: 'year', label: 'Last 365 days' },
]

const SHORT_RANGE = 180  // days; a range up to this long is highlighted in the charts of the whole year

/**
 * What a track or interpret page shows, kept in the URL: a rolling period (`period`, like on the charts) or days
 * from and to, both included (`from`, `to`), and a station or a category (`station`). Days are in the browser's time.
 */
export function usePageFilter() {
  const [searchParams, setSearchParams] = useSearchParams()
  const from = valid(searchParams.get('from'))
  const to = valid(searchParams.get('to'))
  const periodParam = searchParams.get('period')
  const period: Period = periodParam && periodParam in PERIODS ? periodParam as Period : 'all'
  const station = parseStationChoice(searchParams.get('station'))
  const dated = from !== null || to !== null

  // the range of time, undefined ends for open ones
  const since = dated ? (from ? dayjs(from).startOf('day') : undefined) : (sinceOf(period) ? dayjs(sinceOf(period)) : undefined)
  const until = dated && to ? dayjs(to).add(1, 'day').startOf('day') : undefined

  let choice: PeriodChoice = dated ? 'custom' : period
  if (from && to && from.endsWith('-01-01') && to === `${from.slice(0, 4)}-12-31`) choice = `Y${Number(from.slice(0, 4))}`

  const update = (changes: Record<string, string | null>, replace = false) => setSearchParams(params => {
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') params.delete(key)
      else params.set(key, value)
    }
    return params
  }, { replace })

  return {
    from, to, station, choice, since, until,
    /** For the API */
    params: { since: since?.toISOString(), until: until?.toISOString(), ...stationParams(station) },
    /** Whether all plays are shown */
    isAll: !since && !until && station === '',
    /** E.g. 'in 2025', 'on Wed 16 Dec 2026', 'of all time' */
    text: describe(choice, from, to, period),
    /** Whether a day is in a short range, to highlight it */
    isHighlighted: (day: string) => isShort(since, until) && !dayjs(day).isBefore(since) && (!until || dayjs(day).isBefore(until)),

    /** The earliest day is of the first play in the database, for the start of the dates */
    setChoice(value: PeriodChoice, earliest?: string) {
      if (value === 'custom') {
        // a start for the dates: the last 30 days, at most since the earliest day
        const today = dayjs().format(DAY_FORMAT)
        let start = dayjs().subtract(29, 'day').format(DAY_FORMAT)
        if (earliest && start < earliest) start = earliest
        update({ period: null, from: from ?? start, to: to ?? today })
      } else if (value.startsWith('Y')) {
        update({ period: null, from: `${value.slice(1)}-01-01`, to: `${value.slice(1)}-12-31` })
      } else {
        update({ period: value === 'all' ? null : value, from: null, to: null })
      }
    },
    setDates: (newFrom: string | null, newTo: string | null) => update({ period: null, from: newFrom, to: newTo }, true),
    setStation: (value: StationChoice) => update({ station: value === '' ? null : String(value) }),
    showDay: (day: string) => update({ period: null, from: day, to: day }),
    showMonth: (month: string) => update({
      period: null, from: `${month}-01`, to: dayjs(`${month}-01`).endOf('month').format(DAY_FORMAT),
    }),
  }
}

export type PageFilter = ReturnType<typeof usePageFilter>

function valid(day: string | null) {
  return day && /^\d{4}-\d{2}-\d{2}$/.test(day) && dayjs(day).isValid() ? day : null
}

function isShort(since: dayjs.Dayjs | undefined, until: dayjs.Dayjs | undefined) {
  return since !== undefined && (until ?? dayjs()).diff(since, 'day') <= SHORT_RANGE
}

function describe(choice: PeriodChoice, from: string | null, to: string | null, period: Period) {
  if (choice.startsWith('Y')) return `in ${choice.slice(1)}`
  if (choice !== 'custom') return PERIODS[period].text
  const format = (day: string) => dayjs(day).format('D MMM YYYY')
  if (from && from === to) return `on ${dayjs(from).format('ddd D MMM YYYY')}`
  if (from && to && from.endsWith('-01') && dayjs(from).endOf('month').format(DAY_FORMAT) === to) {
    return `in ${dayjs(from).format('MMMM YYYY')}`
  }
  if (from && to) return `from ${format(from)} to ${format(to)}`
  return from ? `since ${format(from)}` : `until ${format(to!)}`
}
