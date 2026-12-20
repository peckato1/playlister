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

/** E.g. 'in the last 7 days', following other words */
export function periodText(period: Period) {
  return i18n.t(`periods.${period}.text`)
}

/** Start of the period, undefined for all time; rounded to the hour so that the parameters, and hence the cache key,
 * stay stable for a while */
export function sinceOf(period: Period) {
  const days = PERIODS[period].days
  return days ? dayjs().startOf('hour').subtract(days, 'day').toISOString() : undefined
}
