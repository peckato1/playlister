import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';

export const PERIODS = {
  week: { label: '7 days', text: 'in the last 7 days', days: 7 },
  month: { label: '30 days', text: 'in the last 30 days', days: 30 },
  year: { label: 'Year', text: 'in the last year', days: 365 },
  all: { label: 'All time', text: 'of all time', days: undefined },
}
export type Period = keyof typeof PERIODS

/** The period of the charts, kept in the URL */
export function usePeriod(): [Period, (period: Period) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = searchParams.get('period')
  const period: Period = value && value in PERIODS ? value as Period : 'month'
  const setPeriod = (p: Period) => setSearchParams(params => {
    if (p === 'month') params.delete('period')
    else params.set('period', p)
    return params
  }, { replace: true })
  return [period, setPeriod]
}

/** Start of the period, undefined for all time; rounded to the hour so that the parameters, and hence the cache key,
 * stay stable for a while */
export function sinceOf(period: Period) {
  const days = PERIODS[period].days
  return days ? dayjs().startOf('hour').subtract(days, 'day').toISOString() : undefined
}
