import { useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import i18n from './i18n';

/** The rolling periods, their texts are in the translations */
export const PERIODS = {
  week: { days: 7 },
  month: { days: 30 },
  year: { days: 365 },
  all: { days: undefined },
}
export type Period = keyof typeof PERIODS

/** E.g. '7 days', for a choice */
export function periodLabel(period: Period) {
  return i18n.t(`periods.${period}.label`)
}

/** E.g. 'in the last 7 days', following other words */
export function periodText(period: Period) {
  return i18n.t(`periods.${period}.text`)
}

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
