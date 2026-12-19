import dayjs from 'dayjs';
import Link from './Link';
import { PlaysSummary } from '../model';

export function formatDay(time: string | null | undefined) {
  return time ? dayjs(time).format('D MMM YYYY') : '–'
}

export function formatDayTime(time: string | null | undefined) {
  return time ? dayjs(time).format('D MMM YYYY, HH:mm') : '–'
}

/** Tiles of the summary; a second one replaces the station count */
export function summaryTiles(summary: PlaysSummary | undefined, second: 'stations' | 'tracks') {
  return [
    { label: 'Plays', value: summary?.plays },
    second === 'stations' ? { label: 'Stations', value: summary?.stations } : { label: 'Tracks', value: summary?.tracks },
    {
      label: 'First played',
      value: summary && formatDay(summary.first_played),
      small: true,
      caption: summary?.first_station && <>on <Link to={`/stations/${summary.first_station.id}`}>{summary.first_station.name}</Link></>,
    },
    { label: 'Last played', value: summary && formatDayTime(summary.last_played), small: true },
  ]
}
