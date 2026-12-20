import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import { StationChoice, parseStationChoice } from './stations';

export const PLAYED_ID = 'played'  // of the table of the plays, to scroll to it

interface Filter {
  day: string | null;  // YYYY-MM-DD
  month: string | null;  // YYYY-MM
  station: StationChoice;
}

/** The plays shown in the table of a track or interpret, kept in the URL: a day or a month, a station or a category */
export function usePlaysFilter() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filter: Filter = {
    day: searchParams.get('day'),
    month: searchParams.get('month'),
    station: parseStationChoice(searchParams.get('station')),
  }

  const update = (changes: Partial<Filter>, options: { replace?: boolean } = {}) => setSearchParams(params => {
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') params.delete(key)
      else params.set(key, String(value))
    }
    return params
  }, options)

  /** Show the plays of a day or a month, optionally of some stations, and scroll to them */
  const show = (period: { day: string } | { month: string }, station: StationChoice) => {
    update({ day: null, month: null, ...period, station })
    // after the table has the new parameters
    setTimeout(() => document.getElementById(PLAYED_ID)?.scrollIntoView({ behavior: 'smooth' }))
  }

  return { filter, update, show }
}

/** The time range of the filter, undefined for all time */
export function rangeOfFilter({ day, month }: Filter) {
  const first = day ? dayjs(day).startOf('day') : month ? dayjs(`${month}-01`).startOf('month') : null
  if (!first || !first.isValid()) return undefined
  return { since: first, until: first.add(1, day ? 'day' : 'month') }
}
