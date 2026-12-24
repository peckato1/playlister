import type { Translation } from './index'

/**
 * Czech; plurals have the forms one (1), few (2–4), many (fractions) and other (0, 5 and more). A text of a period
 * follows other words in a sentence, so it works after any of them: 'Přehrání na jednotlivých stanicích za posledních
 * 7 dní', 'Nehráno v roce 2025'.
 */
const cs: Translation = {
  format: {
    day: 'D. M. YYYY',
    weekdayDay: 'dd D. M. YYYY',
    dayTime: 'dd D. M. YYYY, HH:mm',
    month: 'MMMM YYYY',
    monthShort: 'MMM',
    weekday: 'dddd',
    weekdayShort: 'dd',
    time: 'HH:mm',
    timeSeconds: 'HH:mm:ss',
  },

  count: {
    plays_one: '{{count, number}} přehrání',
    plays_few: '{{count, number}} přehrání',
    plays_many: '{{count, number}} přehrání',
    plays_other: '{{count, number}} přehrání',
    tracks_one: '{{count, number}} skladba',
    tracks_few: '{{count, number}} skladby',
    tracks_many: '{{count, number}} skladby',
    tracks_other: '{{count, number}} skladeb',
    stations_one: '{{count, number}} stanice',
    stations_few: '{{count, number}} stanice',
    stations_many: '{{count, number}} stanice',
    stations_other: '{{count, number}} stanic',
    days_one: '{{count, number}} den',
    days_few: '{{count, number}} dny',
    days_many: '{{count, number}} dne',
    days_other: '{{count, number}} dní',
    times_one: '{{count, number}}×',
    times_few: '{{count, number}}×',
    times_many: '{{count, number}}×',
    times_other: '{{count, number}}×',
    // after 'o', e.g. 'o 12 minut dříve'
    minutes_one: '{{count, number}} minutu',
    minutes_few: '{{count, number}} minuty',
    minutes_many: '{{count, number}} minuty',
    minutes_other: '{{count, number}} minut',
  },

  language: {
    label: 'Jazyk',
    cs: 'Čeština',
    en: 'English',
  },

  nav: {
    label: 'Hlavní',
    breadcrumb: 'Drobečková navigace',
    nowPlaying: 'Právě hraje',
    stations: 'Stanice',
    charts: 'Žebříčky',
  },

  search: {
    placeholder: 'Hledat interprety a skladby',
    nothing: 'Pro „{{query}}“ nic nenalezeno',
    loading: 'Načítání…',
    interprets: 'Interpreti',
    tracks: 'Skladby',
  },

  periods: {
    week: { text: 'za posledních 7 dní' },
    month: { text: 'za posledních 30 dní' },
    year: { text: 'za poslední rok' },
    all: { text: 'za celou dobu' },
  },

  filter: {
    period: 'Období',
    rolling: {
      all: 'Celá doba',
      week: 'Posledních 7 dní',
      month: 'Posledních 30 dní',
      year: 'Posledních 365 dní',
    },
    years: 'Rok',
    other: 'Jiné',
    custom: 'Vlastní rozsah…',
    from: 'Od',
    to: 'Do',
    fromStart: 'Od začátku',
    toToday: 'Do dneška',
    showing: 'Přehrání {{period}}',
    inYear: 'v roce {{year}}',
    onDay: 'dne {{day}}',
    // the month in the nominative, which is also the accusative of all of them: 'za prosinec 2026'
    inMonth: 'za {{month}}',
    fromTo: 'od {{from}} do {{to}}',
    until: 'do {{to}}',
  },

  stations: {
    title: 'Stanice',
    label: 'Stanice',
    all: 'Všechny stanice',
    allLower: 'všechny stanice',
    other: 'Ostatní',
    inactive: 'Už nevysílají',
    onThis: 'na této stanici',
    onCategory: 'na stanicích {{category}}',
    categories: {
      national: { title: 'Celoplošné', all: 'Všechny celoplošné stanice', on: 'na celoplošných stanicích' },
      regional: { title: 'Regionální', all: 'Všechny regionální stanice', on: 'na regionálních stanicích' },
    },
  },

  onAir: {
    music: 'Ve vysílání',
    no_music: 'Bez hudby',
    unknown: 'Neznámo',
  },

  errors: {
    tooLong: 'Načítání trvalo příliš dlouho. Zkuste kratší období, nebo to zkuste později.',
    failed: 'Nepodařilo se načíst, zkuste to později.',
    noStation: 'Taková stanice tu není',
    noInterpret: 'Takový interpret tu není',
    noTrack: 'Taková skladba tu není',
    notFoundHint: 'Odkaz je možná chybný. Zkuste hledání nahoře, nebo přejděte na',
    toHome: 'úvodní stránku',
  },

  home: {
    title: 'Právě hraje',
    meta: 'Živě z Českého rozhlasu, obnovuje se každých {{seconds}} sekund',
    updated: 'aktualizováno {{time}}',
    onlyMusic: 'Jen stanice, kde hraje hudba',
    error: 'Nepodařilo se načíst, co hraje, zkoušíme to znovu.',
    noMusic: 'Na žádné stanici teď nehraje hudba.',
  },

  stationCard: {
    noMusic: 'Mluvené slovo nebo pořad bez playlistu.',
    unknown: 'Český rozhlas neuvádí, co se vysílá.',
    playlist: 'Dnešní playlist →',
  },

  inactive: {
    title: 'Už nevysílají',
    show: 'Zobrazit ({{count}})',
    hide: 'Skrýt',
    noPlays: 'V databázi nejsou žádná přehrání.',
    history: '{{plays}}, {{tracks}},',
    range: 'od {{from}} do {{to}}',
  },

  quickStats: {
    plays: 'Přehrání za posledních 24 hodin',
    tracks: 'Různých skladeb za posledních 24 hodin',
    topTrack: 'Nejhranější skladba za 7 dní',
    topInterpret: 'Nejhranější interpret za 7 dní',
    newTracks: 'Nové skladby za 7 dní',
    allCharts: 'všechny žebříčky',
    mostPlayed: 'nejhranější',
    allOfThem: 'všechny',
  },

  charts: {
    title: 'Žebříčky',
    tracks: 'Skladby',
    track: 'Skladba',
    interprets: 'Interpreti',
    interpret: 'Interpret',
    plays: 'Přehrání',
    empty: 'V tomto období se nic nehrálo.',
    showTop: 'Zobrazit top {{count}}',
    newTracks: 'Nové skladby',
    newSubtitle: 'Poprvé ve vysílání {{where}}: {{tracks}}, nejhranější nahoře',
    noNew: 'V tomto období nejsou žádné nové skladby.',
    trending: 'Na vzestupu',
    trendingSubtitle: {
      week: 'Největší nárůst oproti předchozím 7 dnům',
      month: 'Největší nárůst oproti předchozím 30 dnům',
      year: 'Největší nárůst oproti předchozímu roku',
      other: 'Největší nárůst oproti stejně dlouhému období předtím',
    },
    rise: 'Nárůst',
    new: 'nová',
    noTrending: 'Nic se nehrálo víc než v předchozím období.',
  },

  station: {
    kind: 'Stanice',
    views: 'Pohledy na stanici',
    playlist: 'Playlist',
    stats: 'Statistiky',
    onAir: 'Ve vysílání',
    pending: 'Ve vysílání, ještě neuloženo',
    playingAt: 'Hrálo v {{time}}',
    hint: 'Zadejte čas, např. 16:30 nebo 1630, a stiskněte Enter.',
    notYet: '{{time}} ještě nenastalo.',
    at: 'V {{time}}: {{track}} · {{interpret}}, začátek v {{start}}.',
    gap: ' To bylo o {{minutes}} dříve, mezitím mohlo běžet něco bez playlistu.',
    nothingBefore: 'Tento den se před {{time}} nic nezaznamenalo.',
    today: 'Dnešní playlist',
    playlistOf: 'Playlist ze dne {{day}}',
    noTracks: 'Tento den se nezaznamenaly žádné skladby.',
    whenMusic: 'Kdy hraje hudba',
  },

  dayPicker: {
    previous: 'Předchozí den',
    next: 'Další den',
    day: 'Den',
    today: 'Dnes',
  },

  timeJump: {
    label: 'Co hrálo v',
    invalid: 'Zadejte HH:MM, např. 08:15',
    go: 'Najít',
  },

  profile: {
    plays: 'Přehrání',  // of the period in the bar above
    tracks: 'Různých skladeb',
    average: 'Průměrně přehrání na skladbu',
    averageCaption: 'čím méně, tím pestřejší',
    top: 'Top {{count}} skladeb',
    topCaption: 'ze všech přehrání',
  },

  summary: {
    plays: 'Přehrání',
    stations: 'Stanice',
    tracks: 'Skladby',
    debut: 'Debut',
    firstPlayed: 'Poprvé',
    lastPlayed: 'Naposledy',
    firstInPeriod: 'Poprvé v období',
    lastInPeriod: 'Naposledy v období',
    on: 'na',
    at: 'v\u00a0{{time}}',  // not broken before the time
  },

  overTime: {
    title: 'Přehrání v čase',
    scale: 'Přehrání za',
    perDay: 'Po dnech',
    perMonth: 'Po měsících',
    view: 'Zobrazení',
    chart: 'Graf',
    table: 'Tabulka',
    allMonths: 'Všechny měsíce',
    lastYear: 'za posledních 365 dní',
    inYear: 'v roce {{year}}',
    total: '{{plays}} {{range}}, dní ve vysílání: {{dayCount}}',
    notPlayed: 'Nehráno {{when}}',
    clickDay: 'Kliknutím na den zobrazíte na celé stránce jen ten.',
    clickMonth: 'Kliknutím na měsíc zobrazíte na celé stránce jen ten.',
  },

  heat: {
    fewer: 'Méně',
    more: 'Více',
    busiestDay: 'nejvíc za den {{plays}}',
    busiestHour: 'nejvíc {{when}}: {{amount}}',  // e.g. Po 16–17, the amount is the total or the average
    total: 'celkem {{plays}}',
    average: 'průměrně {{tracks}} za hodinu',
    notPlayed: 'Nehráno',
    click: 'Kliknutím zobrazíte přehrání',
    day: 'Den',
    month: 'Měsíc',
    plays: 'Přehrání',
    daysLabel: 'Přehrání po dnech od {{from}} do {{to}}, vypisuje je tabulka',
    monthsLabel: 'Přehrání po měsících',
  },

  hours: {
    title: 'Kdy se hraje',
    // the Czech readers are in the Prague time, it goes without saying
    subtitle: 'Součet přehrání podle dne v týdnu a hodiny {{period}}',
    averageSubtitle: 'Průměrný počet skladeb za hodinu podle dne v týdnu a hodiny {{period}}',
    label: 'Přehrání podle dne v týdnu a hodiny',
    notPlayed: 'Nehráno.',
  },

  stationBars: {
    title: 'Stanice',
    subtitle: 'Přehrání na jednotlivých stanicích {{period}}',
    notPlayed: 'Nehráno {{period}}.',
    showTop: 'Zobrazit top {{count}}',
    showAll: 'Zobrazit všech {{count}} stanic',
    share: '{{station}}: {{plays}}, {{percent}} %',
  },

  played: {
    title: 'Přehrání',
    // counted in the playlists, with the copies of a shared broadcast
    subtitle: '{{times}} v playlistech stanic {{period}}, od nejnovějších',
    subtitleAll: '{{times}} v playlistech stanic, od nejnovějších',
    notPlayed: 'Nehráno {{period}}.',
    notYet: 'Zatím nehráno.',
    when: 'Kdy',
    track: 'Skladba',
    station: 'Stanice',
    simulcast: 'společné vysílání',
    simulcastHint: 'Stejné vysílání jako na jiné stanici o chvíli dříve. Ve statistikách více stanic se počítá jednou.',
  },

  interpret: {
    kind: 'Interpret',
    meta: '{{tracks}} · {{stations}}',  // 'na 18 stanic' would need the locative
    topTitle: 'Nejhranější skladby',
    topSubtitle: 'Přehrání {{period}}',
    showTop: 'Zobrazit top {{count}}',
    showAll: 'Zobrazit všech {{count}} skladeb',
    notPlayed: 'Nehráno {{period}}.',
    track: 'Skladba',
    plays: 'Přehrání',
  },

  track: {
    kind: 'Skladba',
    by: 'od',
  },

  links: {
    listenOn: 'Poslechnout na',
  },

  footer: {
    // <cro> and <issues> are links
    disclaimer: 'Neoficiální projekt, který není spojen s <cro>Českým rozhlasem</cro>. Data pocházejí z jeho veřejného '
      + 'API a mohou být neúplná nebo nepřesná. Názvy stanic jsou ochranné známky jejich vlastníků. Chyby a připomínky '
      + 'pište do <issues>issues na GitHubu</issues>.',
    version: 'Verze aplikace',
    source: 'Zdrojový kód',
  },
}

export default cs
