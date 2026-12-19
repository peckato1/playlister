import dataclasses

import peewee

from . import model


@dataclasses.dataclass
class Station:
    id: int
    name: str
    loader_class: str
    loader_params: dict[str, str]
    active: bool = True


# IDs are kept stable, played tracks reference them
STATIONS = [
    Station(1, 'ČRo Radiožurnál', 'CzechRadioLoader', {'stationname': 'radiozurnal'}),
    Station(2, 'ČRo Dvojka', 'CzechRadioLoader', {'stationname': 'dvojka'}),
    Station(3, 'ČRo Vltava', 'CzechRadioLoader', {'stationname': 'vltava'}),
    Station(4, 'ČRo Plus', 'CzechRadioLoader', {'stationname': 'plus'}),
    Station(5, 'ČRo Radiožurnál Sport', 'CzechRadioLoader', {'stationname': 'radiozurnal-sport'}),
    Station(6, 'ČRo Rádio Wave', 'CzechRadioLoader', {'stationname': 'radiowave'}),
    Station(7, 'ČRo Rádio Junior', 'CzechRadioLoader', {'stationname': 'radiojunior'}),
    Station(8, 'ČRo D-dur', 'CzechRadioLoader', {'stationname': 'd-dur'}),
    Station(9, 'ČRo Jazz', 'CzechRadioLoader', {'stationname': 'jazz'}),
    Station(10, 'ČRo Pohoda', 'CzechRadioLoader', {'stationname': 'pohoda'}),
    Station(11, 'ČRo Rádio Junior +', 'CzechRadioLoader', {'stationname': 'webik'}, active=False),  # no playlist since 2025
    Station(13, 'ČRo Brno', 'CzechRadioLoader', {'stationname': 'brno'}),
    Station(14, 'ČRo České Budějovice', 'CzechRadioLoader', {'stationname': 'cb'}),
    Station(15, 'ČRo Hradec Králové', 'CzechRadioLoader', {'stationname': 'hradec'}),
    Station(16, 'ČRo Karlovy Vary', 'CzechRadioLoader', {'stationname': 'kv'}),
    Station(17, 'ČRo Liberec', 'CzechRadioLoader', {'stationname': 'liberec'}),
    Station(18, 'ČRo Olomouc', 'CzechRadioLoader', {'stationname': 'olomouc'}),
    Station(19, 'ČRo Ostrava', 'CzechRadioLoader', {'stationname': 'ostrava'}),
    Station(20, 'ČRo Pardubice', 'CzechRadioLoader', {'stationname': 'pardubice'}),
    Station(21, 'ČRo Plzeň', 'CzechRadioLoader', {'stationname': 'plzen'}),
    Station(22, 'ČRo Rádio Praha', 'CzechRadioLoader', {'stationname': 'regina'}),
    Station(23, 'ČRo Střední Čechy', 'CzechRadioLoader', {'stationname': 'strednicechy'}),
    Station(24, 'ČRo Sever', 'CzechRadioLoader', {'stationname': 'sever'}),
    Station(25, 'ČRo Vysočina', 'CzechRadioLoader', {'stationname': 'vysocina'}),
    Station(26, 'ČRo Zlín', 'CzechRadioLoader', {'stationname': 'zlin'}),
]


def sync_stations(db: peewee.Database, stations: list[Station] = STATIONS):
    """Insert or update the stations in the database to match the list"""
    with db.atomic():
        for station in stations:
            (model.Station
             .insert(id=station.id, name=station.name, loader_class=station.loader_class, active=station.active)
             .on_conflict(conflict_target=[model.Station.id],
                          preserve=[model.Station.name, model.Station.loader_class, model.Station.active])
             .execute())

            model.LoaderParams.delete().where(model.LoaderParams.station == station.id).execute()
            if station.loader_params:
                model.LoaderParams.insert_many([
                    {'station': station.id, 'key': key, 'value': value}
                    for key, value in station.loader_params.items()
                ]).execute()
