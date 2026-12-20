import dayjs from 'dayjs';
import i18n, { currentLanguage } from './index';
import en from './en';

export type DateFormat = keyof typeof en.format

/** A number in the current language, e.g. 3,163 or 3 163 */
export function formatNumber(n: number, options?: Intl.NumberFormatOptions) {
  return n.toLocaleString(currentLanguage(), options)
}

/** A time or a day in a format of the current language; dayjs has its locale */
export function formatDate(value: dayjs.ConfigType, format: DateFormat) {
  return dayjs(value).format(i18n.t(`format.${format}`))
}

/** E.g. the weekday 'po' as a label: 'Po' */
export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
