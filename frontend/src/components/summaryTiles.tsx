import dayjs from 'dayjs';
import Link from './Link';
import { PlaysSummary } from '../model';

export function formatDay(time: string | null | undefined) {
  return time ? dayjs(time).format('D MMM YYYY') : '–'
}

/** 'on' the station of the first play, linked */
function onStation(summary: PlaysSummary) {
  const station = summary.first_station
  return station && <>on <Link to={`/stations/${station.id}`}>{station.name}</Link></>
}

/**
 * Tiles of the summary; a second one replaces the station count. The debut, the first of all the plays, gets its own
 * tile when it differs from the first play of the summary, e.g. of a period.
 */
export function summaryTiles(summary: PlaysSummary | undefined, second: 'stations' | 'tracks', debut?: PlaysSummary) {
  const showDebut = summary && debut?.first_played && debut.first_played !== summary.first_played
  return [
    { label: 'Plays', value: summary?.plays },
    second === 'stations' ? { label: 'Stations', value: summary?.stations } : { label: 'Tracks', value: summary?.tracks },
    ...(showDebut ? [{ label: 'Debut', value: formatDay(debut.first_played), small: true, caption: onStation(debut) }] : []),
    { label: 'First played', value: summary && formatDay(summary.first_played), small: true, caption: summary && onStation(summary) },
    {
      label: 'Last played',
      value: summary && formatDay(summary.last_played),
      small: true,
      caption: summary?.last_played && `at ${dayjs(summary.last_played).format('HH:mm')}`,
    },
  ]
}
