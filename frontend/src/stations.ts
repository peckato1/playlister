import i18n from './i18n';

/** The categories of the stations, in the order of the UI; their texts are in the translations */
export const CATEGORIES = ['national', 'regional'] as const
export type Category = typeof CATEGORIES[number]

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value)
}

/** E.g. 'National', 'All national stations' or 'on the national stations' */
export function categoryText(category: Category, text: 'title' | 'all' | 'on') {
  return i18n.t(`stations.categories.${category}.${text}`)
}

/** A station by its id, all the stations of a category by its name, or '' for all stations */
export type StationChoice = number | string

/** From a value in the URL or of a select */
export function parseStationChoice(value: string | null | undefined): StationChoice {
  if (!value) return ''
  return /^\d+$/.test(value) ? Number(value) : value
}

/** The parameters of the API for the choice */
export function stationParams(choice: StationChoice | undefined): { station?: number, category?: string } {
  if (typeof choice === 'number') return { station: choice }
  return choice ? { category: choice } : {}
}

/** E.g. 'on this station', to follow 'Not played'; '' for all stations */
export function onStations(choice: StationChoice | undefined) {
  if (typeof choice === 'number') return i18n.t('stations.onThis')
  if (!choice) return ''
  return isCategory(choice) ? categoryText(choice, 'on') : i18n.t('stations.onCategory', { category: choice })
}
