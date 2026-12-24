/**
 * The texts of the app in English, the reference for the other languages. A text of a period, e.g. `periods.week.text`,
 * follows other words in a sentence: 'Plays on each station in the last 7 days'.
 */
const en = {
  // of dayjs
  format: {
    day: 'D MMM YYYY',
    weekdayDay: 'ddd D MMM YYYY',
    dayTime: 'ddd D MMM YYYY, HH:mm',
    month: 'MMMM YYYY',
    monthShort: 'MMM',
    weekday: 'dddd',
    weekdayShort: 'ddd',
    time: 'HH:mm',
    timeSeconds: 'HH:mm:ss',
  },

  count: {
    plays_one: '{{count, number}} play',
    plays_other: '{{count, number}} plays',
    tracks_one: '{{count, number}} track',
    tracks_other: '{{count, number}} tracks',
    stations_one: '{{count, number}} station',
    stations_other: '{{count, number}} stations',
    days_one: '{{count, number}} day',
    days_other: '{{count, number}} days',
    times_one: '{{count, number}} time',
    times_other: '{{count, number}} times',
    minutes_one: '{{count, number}} minute',
    minutes_other: '{{count, number}} minutes',
  },

  language: {
    label: 'Language',
    cs: 'Čeština',
    en: 'English',
  },

  nav: {
    label: 'Main',
    breadcrumb: 'Breadcrumb',
    nowPlaying: 'Now playing',
    stations: 'Stations',
    charts: 'Charts',
  },

  search: {
    placeholder: 'Search interprets and tracks',
    nothing: 'Nothing found for “{{query}}”',
    loading: 'Loading…',
    interprets: 'Interprets',
    tracks: 'Tracks',
  },

  periods: {
    week: { text: 'in the last 7 days' },
    month: { text: 'in the last 30 days' },
    year: { text: 'in the last year' },
    all: { text: 'of all time' },
  },

  filter: {
    period: 'Period',
    rolling: {
      all: 'All time',
      week: 'Last 7 days',
      month: 'Last 30 days',
      year: 'Last 365 days',
    },
    years: 'Year',
    other: 'Other',
    custom: 'Custom dates…',
    from: 'From',
    to: 'To',
    fromStart: 'From the start',
    toToday: 'To today',
    showing: 'Showing plays {{period}}',
    // texts of periods
    inYear: 'in {{year}}',
    onDay: 'on {{day}}',
    inMonth: 'in {{month}}',
    fromTo: 'from {{from}} to {{to}}',
    until: 'until {{to}}',
  },

  stations: {
    title: 'Stations',
    label: 'Station',
    all: 'All stations',
    allLower: 'all stations',
    other: 'Other',
    inactive: 'No longer broadcasting',
    onThis: 'on this station',
    onCategory: 'on the {{category}} stations',
    categories: {
      national: { title: 'National', all: 'All national stations', on: 'on the national stations' },
      regional: { title: 'Regional', all: 'All regional stations', on: 'on the regional stations' },
    },
  },

  onAir: {
    music: 'On air',
    no_music: 'No music',
    unknown: 'Unknown',
  },

  errors: {
    tooLong: 'Loading took too long. Try a shorter period, or try again later.',
    failed: 'Could not load, try again later.',
    noStation: 'No such station',
    noInterpret: 'No such interpret',
    noTrack: 'No such track',
    notFoundHint: 'The link may be wrong. Try the search above, or go to the',
    toHome: 'home page',
  },

  home: {
    title: 'Now playing',
    meta: 'Live from Český rozhlas, refreshed every {{seconds}} seconds',
    updated: 'updated {{time}}',
    onlyMusic: 'Only stations playing music',
    error: 'Could not load what is playing, retrying.',
    noMusic: 'No station is playing music right now.',
  },

  stationCard: {
    noMusic: 'Speech or a programme without a playlist.',
    unknown: 'Český rozhlas did not say what is on air.',
    playlist: 'Today’s playlist →',
  },

  inactive: {
    title: 'No longer broadcasting',
    show: 'Show {{count}}',
    hide: 'Hide',
    noPlays: 'No plays in the database.',
    history: '{{plays}} of {{tracks}},',
    range: 'from {{from}} to {{to}}',
  },

  quickStats: {
    plays: 'Plays in the last 24 hours',
    tracks: 'Different tracks in the last 24 hours',
    topTrack: 'Most played track, last 7 days',
    topInterpret: 'Most played interpret, last 7 days',
    newTracks: 'New tracks, last 7 days',
    allCharts: 'all charts',
    mostPlayed: 'most played',
    allOfThem: 'all of them',
  },

  charts: {
    title: 'Charts',
    tracks: 'Tracks',
    track: 'Track',
    interprets: 'Interprets',
    interpret: 'Interpret',
    plays: 'Plays',
    empty: 'Nothing played in this period.',
    showTop: 'Show top {{count}}',
    newTracks: 'New tracks',
    newSubtitle: '{{tracks}} first played {{where}}, the most played first',
    noNew: 'No new tracks in this period.',
    trending: 'Trending',
    trendingSubtitle: {
      week: 'The biggest rise against the 7 days before',
      month: 'The biggest rise against the 30 days before',
      year: 'The biggest rise against the year before',
      other: 'The biggest rise against as long a period before',
    },
    rise: 'Rise',
    new: 'new',
    noTrending: 'Nothing played more than in the period before.',
  },

  station: {
    kind: 'Station',
    views: 'Station views',
    playlist: 'Playlist',
    stats: 'Statistics',
    onAir: 'On air',
    pending: 'On air, not saved yet',
    playingAt: 'Playing at {{time}}',
    hint: 'Type a time like 16:30 or 1630 and press Enter.',
    notYet: '{{time}} has not come yet.',
    at: 'At {{time}}: {{track}} · {{interpret}}, started {{start}}.',
    gap: ' That was {{minutes}} before, something without a playlist may have been on air.',
    nothingBefore: 'Nothing was recorded on this day before {{time}}.',
    today: 'Today’s playlist',
    playlistOf: 'Playlist of {{day}}',
    noTracks: 'No tracks were recorded on this day.',
    whenMusic: 'When it plays music',
  },

  dayPicker: {
    previous: 'Previous day',
    next: 'Next day',
    day: 'Day',
    today: 'Today',
  },

  timeJump: {
    label: 'What was playing at',
    invalid: 'Use HH:MM, e.g. 08:15',
    go: 'Go',
  },

  profile: {
    plays: 'Plays',  // of the period in the bar above
    tracks: 'Different tracks',
    average: 'Plays of a track on average',
    averageCaption: 'the fewer, the more varied',
    top: 'The top {{count}} tracks',
    topCaption: 'of all plays',
  },

  summary: {
    plays: 'Plays',
    stations: 'Stations',
    tracks: 'Tracks',
    debut: 'Debut',
    firstPlayed: 'First played',
    lastPlayed: 'Last played',
    firstInPeriod: 'First in the period',
    lastInPeriod: 'Last in the period',
    on: 'on',  // a station
    at: 'at\u00a0{{time}}',  // not broken before the time
  },

  overTime: {
    title: 'Plays over time',
    scale: 'Plays per',
    perDay: 'Per day',
    perMonth: 'Per month',
    view: 'View',
    chart: 'Chart',
    table: 'Table',
    allMonths: 'All months, in Prague time',
    lastYear: 'in the last 365 days',
    inYear: 'in {{year}}',
    total: '{{plays}} on {{days}} {{range}}',
    notPlayed: 'Not played {{when}}',
    clickDay: 'Click a day to show only it on the whole page.',
    clickMonth: 'Click a month to show only it on the whole page.',
  },

  heat: {
    fewer: 'Fewer',
    more: 'More',
    busiestDay: 'busiest day {{plays}}',
    busiestHour: 'busiest {{when}}: {{amount}}',  // e.g. Mo 16–17, the amount is the total or the average
    total: '{{plays}} in total',
    average: '{{tracks}} an hour on average',
    notPlayed: 'Not played',
    click: 'Click for the plays',
    day: 'Day',
    month: 'Month',
    plays: 'Plays',
    daysLabel: 'Plays per day from {{from}} to {{to}}, the table view lists them',
    monthsLabel: 'Plays per month',
  },

  hours: {
    title: 'When it is played',
    subtitle: 'All the plays by weekday and hour {{period}}, Prague time',
    averageSubtitle: 'Tracks in an hour on average by weekday and hour {{period}}, Prague time',
    label: 'Plays per weekday and hour of the day',
    notPlayed: 'Not played.',
  },

  stationBars: {
    title: 'Stations',
    subtitle: 'Plays on each station {{period}}',
    notPlayed: 'Not played {{period}}.',
    showTop: 'Show top {{count}}',
    showAll: 'Show all {{count}} stations',
    share: '{{station}}: {{plays}}, {{percent}} %',
  },

  played: {
    title: 'Played',
    // counted in the playlists, with the copies of a shared broadcast
    subtitle: '{{times}} in the playlists of the stations {{period}}, newest first',
    subtitleAll: '{{times}} in the playlists of the stations, newest first',
    notPlayed: 'Not played {{period}}.',
    notYet: 'Not played yet.',
    when: 'When',
    track: 'Track',
    station: 'Station',
    simulcast: 'shared broadcast',
    simulcastHint: 'The same broadcast as on another station a while before. Statistics of several stations count it once.',
  },

  interpret: {
    kind: 'Interpret',
    meta: '{{tracks}} played on {{stations}}',
    topTitle: 'Most played tracks',
    topSubtitle: 'Plays {{period}}',
    showTop: 'Show top {{count}}',
    showAll: 'Show all {{count}} tracks',
    notPlayed: 'Not played {{period}}.',
    track: 'Track',
    plays: 'Plays',
  },

  track: {
    kind: 'Track',
    by: 'by',
  },

  links: {
    listenOn: 'Listen on',
  },

  footer: {
    // <cro> and <issues> are links
    disclaimer: 'An unofficial project, not affiliated with <cro>Czech Radio</cro>. The data come from its public API '
      + 'and may be incomplete or inaccurate. The names of the stations are trademarks of their owners. Report bugs and '
      + 'feedback in the <issues>GitHub issues</issues>.',
    version: 'The version of the app',
    source: 'Source code',
  },
}

export default en
