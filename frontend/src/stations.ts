/** The categories of the stations, in the order of the UI */
export const CATEGORIES = [
  { category: 'national', title: 'National', all: 'All national stations', on: 'on the national stations' },
  { category: 'regional', title: 'Regional', all: 'All regional stations', on: 'on the regional stations' },
]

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
  if (typeof choice === 'number') return 'on this station'
  if (!choice) return ''
  return CATEGORIES.find(c => c.category === choice)?.on ?? `on the ${choice} stations`
}
