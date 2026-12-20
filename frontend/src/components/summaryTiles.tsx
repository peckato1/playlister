import i18n from '../i18n';
import { formatDate } from '../i18n/format';
import Link from './Link';
import { PlaysSummary, Station } from '../model';
import { stationPath } from '../paths';

export function formatDay(time: string | null | undefined) {
  return time ? formatDate(time, 'day') : '–'
}

/** 'on' the station, linked */
function onStation(station: Station | null) {
  return station && <>{i18n.t('summary.on')} <Link to={stationPath(station)}>{station.name}</Link></>
}

/**
 * Tiles of the summary; a second one replaces the station count. The debut, the first of all the plays, gets its own
 * tile when it differs from the first play of the summary, e.g. of a period. The first and the last play are said to
 * be of the period when the summary is of a part of the time.
 */
export function summaryTiles(summary: PlaysSummary | undefined, second: 'stations' | 'tracks', debut?: PlaysSummary,
  ofPeriod = false) {
  const t = i18n.t
  const showDebut = summary && debut?.first_played && debut.first_played !== summary.first_played
  return [
    { key: 'plays', label: t('summary.plays'), value: summary?.plays },
    second === 'stations'
      ? { key: 'stations', label: t('summary.stations'), value: summary?.stations }
      : { key: 'tracks', label: t('summary.tracks'), value: summary?.tracks },
    ...(showDebut ? [{ key: 'debut', label: t('summary.debut'), value: formatDay(debut.first_played), small: true, caption: onStation(debut.first_station) }] : []),
    {
      key: 'first', label: t(ofPeriod ? 'summary.firstInPeriod' : 'summary.firstPlayed'),
      value: summary && formatDay(summary.first_played), small: true,
      caption: summary && onStation(summary.first_station),
    },
    {
      key: 'last',
      label: t(ofPeriod ? 'summary.lastInPeriod' : 'summary.lastPlayed'),
      value: summary && formatDay(summary.last_played),
      small: true,
      caption: summary?.last_played && <>
        {onStation(summary.last_station)} {t('summary.at', { time: formatDate(summary.last_played, 'time') })}
      </>,
    },
  ]
}
