export interface Station {
  id: number;
  name: string;
  loader_interval: string | null;
  active: boolean;
  category: 'national' | 'regional' | string;
  url: string | null;  // web page of the station
}

export interface Interpret {
  id: number;
  name: string;
}

export interface Track {
  id: number;
  name: string;
  interpret: Interpret;
}

export interface TrackPlayed {
  start: string;
  synced_at: string;
  station: Station;
  track: Track;
  simulcast: boolean;  // a copy of the broadcast of another station, which played it a while before
}

export interface Paginated<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    last_page: number;
    limit: number;
  };
}

export interface TrackPlays {
  track: Track;
  plays: number;
}

export interface TrendingTrack {
  track: Track;
  plays: number;
  previous_plays: number;  // in the period of the same length before
}

export interface InterpretPlays {
  interpret: Interpret;
  plays: number;
}

export interface StationPlays {
  station: Station;
  plays: number;
}

export interface SearchResult {
  interprets: InterpretPlays[];
  tracks: TrackPlays[];
}

export interface PlaysSummary {
  plays: number;
  stations: number;
  tracks: number;
  first_played: string | null;
  first_station: Station | null;  // of the first play
  last_played: string | null;
  last_station: Station | null;  // of the last play
}

export interface PlaysSpan {
  first_played: string | null;  // the oldest play in the database
  last_played: string | null;
}

export interface StationNow {
  station: Station;
  status: 'music' | 'no_music' | 'unknown';
  since: string | null;
  track_name: string | null;
  interpret_name: string | null;
  interpret: Interpret | null;
  track: Track | null;
}
