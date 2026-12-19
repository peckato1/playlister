import dataclasses
import datetime


@dataclasses.dataclass
class Played:
    start: datetime.datetime
    track_name: str
    interpret_name: str
    track_meta: dict | None = None
    interpret_meta: dict | None = None


@dataclasses.dataclass
class NowPlaying:
    """What a station is broadcasting, music or not"""
    since: datetime.datetime | None  # when the track, or the programme without music, started
    updated_at: datetime.datetime | None  # when the source last updated the information
    track_name: str | None = None  # None if no music is playing
    interpret_name: str | None = None
