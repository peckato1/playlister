import { createContext } from 'react';
import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import { useApi } from './hooks/useApi';
import i18n from './i18n';
import { formatDate } from './i18n/format';
import { PlaysSpan } from './model';
import { PERIODS, Period, periodText, sinceOf } from './period';
import { StationChoice, parseStationChoice, stationParams } from './stations';
import { DAY_FORMAT } from './time';

/** The choices of the period: a rolling one, a calendar year as `Y2025`, or dates from and to */
export type PeriodChoice = Period | `Y${number}` | 'custom'

/** The rolling periods of the choice, in its order; labels are `filter.rolling.*` */
export const ROLLING: Period[] = ['all', 'week', 'month', 'year']

/** The search the links to tracks and interprets add, e.g. `?period=week`: the filter of the page they are on */
export const LinkSearch = createContext('')

/**
 * What a page shows, kept in the URL: a rolling period (`period`) or days from and to, both included (`from`, `to`),
 * and a station or a category (`station`). Days are in the browser's time. Without a period in the URL it is the
 * page's default one: all time of a track or interpret, the last 30 days of the charts.
 */
export function usePageFilter(defaultPeriod: Period = 'all') {
  const [searchParams, setSearchParams] = useSearchParams()
  const from = valid(searchParams.get('from'))
  const to = valid(searchParams.get('to'))
  const periodParam = searchParams.get('period')
  const period: Period = periodParam && periodParam in PERIODS ? periodParam as Period : defaultPeriod
  const station = parseStationChoice(searchParams.get('station'))
  const dated = from !== null || to !== null
  // the day of the first play in the database: the earliest one to choose, and where a period without a start begins
  const span = useApi<PlaysSpan>('/stats/span')
  const earliest = span.data?.first_played ? dayjs(span.data.first_played).format(DAY_FORMAT) : undefined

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
    from, to, station, choice, since, until, earliest,
    /** For the API */
    params: { since: since?.toISOString(), until: until?.toISOString(), ...stationParams(station) },
    /** Whether all plays are shown */
    isAll: !since && !until && station === '',
    /** E.g. 'in 2025', 'on Wed 16 Dec 2026', 'of all time' */
    text: describe(choice, from, to, period, earliest),
    /**
     * The search of a link to a track or interpret, for this period and, unless left out, these stations; their pages
     * show all time by default
     */
    linkSearch(withStation = true) {
      const params = new URLSearchParams()
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      if (!dated && period !== 'all') params.set('period', period)
      if (withStation && station !== '') params.set('station', String(station))
      const search = params.toString()
      return search && `?${search}`
    },
    /** Whether some of the days, YYYY-MM-DD, from and to, both included, are in the period, e.g. to fade the others */
    inPeriod: (first: string, last = first) =>
      (!since || dayjs(last).add(1, 'day').isAfter(since)) && (!until || dayjs(first).isBefore(until)),

    setChoice(value: PeriodChoice) {
      if (value === 'custom') {
        // a start for the dates: the last 30 days, at most since the earliest day
        const today = dayjs().format(DAY_FORMAT)
        let start = dayjs().subtract(29, 'day').format(DAY_FORMAT)
        if (earliest && start < earliest) start = earliest
        update({ period: null, from: from ?? start, to: to ?? today })
      } else if (value.startsWith('Y')) {
        update({ period: null, from: `${value.slice(1)}-01-01`, to: `${value.slice(1)}-12-31` })
      } else {
        update({ period: value === defaultPeriod ? null : value, from: null, to: null })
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

function describe(choice: PeriodChoice, chosenFrom: string | null, chosenTo: string | null, period: Period, earliest?: string) {
  const t = i18n.t
  if (choice.startsWith('Y')) return t('filter.inYear', { year: choice.slice(1) })
  if (choice !== 'custom') return periodText(period)
  // an open end as the day it stands for, the first one with a play or today; the start once it is known
  const from = chosenFrom ?? earliest ?? null
  const to = chosenTo ?? dayjs().format(DAY_FORMAT)
  const day = (value: string) => formatDate(value, 'day')
  if (from && from === to) return t('filter.onDay', { day: formatDate(from, 'weekdayDay') })
  if (from && from.endsWith('-01') && dayjs(from).endOf('month').format(DAY_FORMAT) === to) {
    return t('filter.inMonth', { month: formatDate(from, 'month') })
  }
  if (from) return t('filter.fromTo', { from: day(from), to: day(to) })
  return t('filter.until', { to: day(to) })  // until the first play is known
}
