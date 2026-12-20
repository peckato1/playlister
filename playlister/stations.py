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
    category: str = 'national'  # 'national' or 'regional'
    url: str | None = None  # web page of the station


# IDs are kept stable, played tracks reference them
STATIONS = [
    Station(1, 'ČRo Radiožurnál', 'CzechRadioLoader', {'stationname': 'radiozurnal'},
            url='https://radiozurnal.rozhlas.cz/'),
    Station(2, 'ČRo Dvojka', 'CzechRadioLoader', {'stationname': 'dvojka'},
            url='https://dvojka.rozhlas.cz/'),
    Station(3, 'ČRo Vltava', 'CzechRadioLoader', {'stationname': 'vltava'},
            url='https://vltava.rozhlas.cz/'),
    Station(4, 'ČRo Plus', 'CzechRadioLoader', {'stationname': 'plus'},
            url='https://plus.rozhlas.cz/'),
    Station(5, 'ČRo Radiožurnál Sport', 'CzechRadioLoader', {'stationname': 'radiozurnal-sport'},
            url='https://sport.rozhlas.cz/'),
    Station(6, 'ČRo Rádio Wave', 'CzechRadioLoader', {'stationname': 'radiowave'},
            url='https://wave.rozhlas.cz/'),
    Station(7, 'ČRo Rádio Junior', 'CzechRadioLoader', {'stationname': 'radiojunior'},
            url='https://junior.rozhlas.cz/'),
    Station(8, 'ČRo D-dur', 'CzechRadioLoader', {'stationname': 'd-dur'},
            url='https://d-dur.rozhlas.cz/'),
    Station(9, 'ČRo Jazz', 'CzechRadioLoader', {'stationname': 'jazz'},
            url='https://jazz.rozhlas.cz/'),
    Station(10, 'ČRo Pohoda', 'CzechRadioLoader', {'stationname': 'pohoda'},
            url='https://pohoda.rozhlas.cz/'),
    Station(11, 'ČRo Rádio Junior +', 'CzechRadioLoader', {'stationname': 'webik'}, active=False),  # no playlist since 2025
    Station(13, 'ČRo Brno', 'CzechRadioLoader', {'stationname': 'brno'}, category='regional',
            url='https://brno.rozhlas.cz/'),
    Station(14, 'ČRo České Budějovice', 'CzechRadioLoader', {'stationname': 'cb'}, category='regional',
            url='https://budejovice.rozhlas.cz/'),
    Station(15, 'ČRo Hradec Králové', 'CzechRadioLoader', {'stationname': 'hradec'}, category='regional',
            url='https://hradec.rozhlas.cz/'),
    Station(16, 'ČRo Karlovy Vary', 'CzechRadioLoader', {'stationname': 'kv'}, category='regional',
            url='https://vary.rozhlas.cz/'),
    Station(17, 'ČRo Liberec', 'CzechRadioLoader', {'stationname': 'liberec'}, category='regional',
            url='https://liberec.rozhlas.cz/'),
    Station(18, 'ČRo Olomouc', 'CzechRadioLoader', {'stationname': 'olomouc'}, category='regional',
            url='https://olomouc.rozhlas.cz/'),
    Station(19, 'ČRo Ostrava', 'CzechRadioLoader', {'stationname': 'ostrava'}, category='regional',
            url='https://ostrava.rozhlas.cz/'),
    Station(20, 'ČRo Pardubice', 'CzechRadioLoader', {'stationname': 'pardubice'}, category='regional',
            url='https://pardubice.rozhlas.cz/'),
    Station(21, 'ČRo Plzeň', 'CzechRadioLoader', {'stationname': 'plzen'}, category='regional',
            url='https://plzen.rozhlas.cz/'),
    Station(22, 'ČRo Rádio Praha', 'CzechRadioLoader', {'stationname': 'regina'}, category='regional',
            url='https://praha.rozhlas.cz/'),
    Station(23, 'ČRo Střední Čechy', 'CzechRadioLoader', {'stationname': 'strednicechy'}, category='regional',
            url='https://strednicechy.rozhlas.cz/'),
    Station(24, 'ČRo Sever', 'CzechRadioLoader', {'stationname': 'sever'}, category='regional',
            url='https://sever.rozhlas.cz/'),
    Station(25, 'ČRo Vysočina', 'CzechRadioLoader', {'stationname': 'vysocina'}, category='regional',
            url='https://vysocina.rozhlas.cz/'),
    Station(26, 'ČRo Zlín', 'CzechRadioLoader', {'stationname': 'zlin'}, category='regional',
            url='https://zlin.rozhlas.cz/'),
]


def sync_stations(db: peewee.Database, stations: list[Station] = STATIONS):
    """Insert or update the stations in the database to match the list"""
    with db.atomic():
        for station in stations:
            (model.Station
             .insert(id=station.id, name=station.name, loader_class=station.loader_class, active=station.active,
                     category=station.category, url=station.url)
             .on_conflict(conflict_target=[model.Station.id],
                          preserve=[model.Station.name, model.Station.loader_class, model.Station.active,
                                    model.Station.category, model.Station.url])
             .execute())

            model.LoaderParams.delete().where(model.LoaderParams.station == station.id).execute()
            if station.loader_params:
                model.LoaderParams.insert_many([
                    {'station': station.id, 'key': key, 'value': value}
                    for key, value in station.loader_params.items()
                ]).execute()
