import datetime
from loguru import logger
from .. import model, simulcast


def createMetadata(metadata_cls, instance: model.BaseModel, meta: dict):
    if metadata_cls == model.InterpretMetadata:
        fk_column = 'interpret'
    elif metadata_cls == model.TrackMetadata:
        fk_column = 'track'
    else:
        raise ValueError("Unknown metadata class")

    metadata_cls.insert_many([{
        'key': key,
        'value': value,
        fk_column: instance.id
    } for key, value in meta.items()]).on_conflict_ignore().execute()  # TODO Really ignore? At least warn when conflicts (fk, key) -> value happen


class DatabaseWriter:
    def __init__(self, db, station: model.Station):
        self.db = db
        self.station = station

    def write(self, sync_time: datetime.datetime, tracks):
        with self.db.atomic():
            known = self._known_entries(tracks)
            new = [e for e in tracks if self._entry_key(e) not in known]
            logger.debug(f'{len(new)} of {len(tracks)} entries are new for {self.station.name}')

            for entry in new:
                self._persist_entry(entry, sync_time)
            if new:
                simulcast.mark(self.db, min(e.start for e in new), max(e.start for e in new))

    @staticmethod
    def _entry_key(entry):
        # the start as it is stored, in whole seconds
        start = model.TrackPlayed.start.python_value(model.TrackPlayed.start.db_value(entry.start))
        return start, model.normalize_name(entry.interpret_name), model.normalize_name(entry.track_name)

    def _known_entries(self, tracks) -> set:
        """Keys of the entries that are already stored, the loaders fetch whole days repeatedly"""
        if not tracks:
            return set()

        query = (model.TrackPlayed
                 .select(model.TrackPlayed.start, model.Interpret.name_norm, model.Track.name_norm)
                 .join(model.Track)
                 .join(model.Interpret)
                 .where(model.TrackPlayed.station == self.station,
                        model.TrackPlayed.start.between(min(e.start for e in tracks), max(e.start for e in tracks)))
                 .tuples())
        return set(query)

    def _persist_entry(self, entry, sync_time):
        interpret = self._find_interpret(entry.interpret_name, meta=entry.interpret_meta)
        track = self._find_track(interpret, entry.track_name, meta=entry.track_meta)
        model.TrackPlayed.get_or_create(track_id=track.id, start=entry.start, station=self.station, defaults={'synced_at': sync_time})

    def _find_interpret(self, name: str, meta=None):
        m = model.Interpret.get_or_none(model.Interpret.name_norm == model.normalize_name(name))
        if m is None:
            logger.trace(f"Creating interpret '{name}'")
            m = model.Interpret.create(name=name)

        createMetadata(model.InterpretMetadata, m, meta or {})
        return m

    def _find_track(self, interpret: model.Interpret, name: str, meta=None):
        m = model.Track.get_or_none(model.Track.interpret == interpret,
                                    model.Track.name_norm == model.normalize_name(name))
        if m is None:
            logger.trace(f"Creating track '{name}' by '{interpret.name}'")
            m = model.Track.create(name=name, interpret=interpret)

        createMetadata(model.TrackMetadata, m, meta or {})
        return m
