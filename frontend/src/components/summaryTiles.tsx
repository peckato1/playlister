import i18n from '../i18n';
import { formatDate } from '../i18n/format';
import Link from './Link';
import { PlaysSummary } from '../model';
import { stationPath } from '../paths';

export function formatDay(time: string | null | undefined) {
  return time ? formatDate(time, 'day') : '–'
}

/** 'on' the station of the first play, linked */
function onStation(summary: PlaysSummary) {
  const station = summary.first_station
  return station && <>{i18n.t('summary.on')} <Link to={stationPath(station)}>{station.name}</Link></>
}

/**
 * Tiles of the summary; a second one replaces the station count. The debut, the first of all the plays, gets its own
 * tile when it differs from the first play of the summary, e.g. of a period.
 */
export function summaryTiles(summary: PlaysSummary | undefined, second: 'stations' | 'tracks', debut?: PlaysSummary) {
  const t = i18n.t
  const showDebut = summary && debut?.first_played && debut.first_played !== summary.first_played
  return [
    { key: 'plays', label: t('summary.plays'), value: summary?.plays },
    second === 'stations'
      ? { key: 'stations', label: t('summary.stations'), value: summary?.stations }
      : { key: 'tracks', label: t('summary.tracks'), value: summary?.tracks },
    ...(showDebut ? [{ key: 'debut', label: t('summary.debut'), value: formatDay(debut.first_played), small: true, caption: onStation(debut) }] : []),
    {
      key: 'first', label: t('summary.firstPlayed'), value: summary && formatDay(summary.first_played), small: true,
      caption: summary && onStation(summary),
    },
    {
      key: 'last',
      label: t('summary.lastPlayed'),
      value: summary && formatDay(summary.last_played),
      small: true,
      caption: summary?.last_played && t('summary.at', { time: formatDate(summary.last_played, 'time') }),
    },
  ]
}
