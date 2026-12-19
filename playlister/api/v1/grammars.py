import datetime
import enum
import functools
import typing

import lark
import peewee
import playlister.model as m


class QueryError(ValueError):
    pass


def field_to_column(field, allowed_fields):
    if field not in allowed_fields:
        raise QueryError(f"Unknown field '{field}'")

    if field == "interpret":
        return m.Interpret.name
    if field == "track":
        return m.Track.name
    if field == "station":
        return m.Station.name
    if field == "start":
        return m.TrackPlayed.start
    if field == "synced":
        return m.TrackPlayed.synced_at
    raise ValueError(f"Unknown field '{field}'")


def pw_contains(pw_field, value: str):
    """Case-insensitive substring match, value is taken literally"""

    # SQLite's LIKE folds only ASCII letters, search the normalized names where available
    if pw_field is m.Interpret.name or pw_field is m.Track.name:
        pw_field = pw_field.model.name_norm
        value = m.normalize_name(value)

    return pw_like(pw_field, f"%{escape_like(value)}%")


def escape_like(value: str) -> str:
    """Escapes the wildcards of LIKE, for patterns used with pw_like()"""
    return value.replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_')


def pw_like(pw_field, pattern: str):
    return peewee.NodeList((pw_field, peewee.SQL('LIKE'), peewee.Value(pattern), peewee.SQL("ESCAPE '\\'")),
                           parens=True)


def pw_op(op, pw_field, value):
    if op == OperatorType.ILIKE:
        return pw_contains(pw_field, str(value))
    return peewee.Expression(pw_field, op, value)


class OperatorType(enum.StrEnum):
    ILIKE = peewee.OP.ILIKE
    GT = peewee.OP.GT
    GEQ = peewee.OP.GTE
    LT = peewee.OP.LT
    LEQ = peewee.OP.LTE


class SortOperatorType(enum.StrEnum):
    ASC = enum.auto()
    DESC = enum.auto()


def pw_sortop(op: SortOperatorType, pw_field):
    if op == SortOperatorType.ASC:
        return +pw_field
    elif op == SortOperatorType.DESC:
        return -pw_field
    else:
        raise ValueError(f"Unknown sort operator '{op}'")


class SearchTransformer(lark.Transformer):
    def __init__(self, allowed_fields):
        super().__init__()
        self.allowed_fields = allowed_fields

    def start(self, children):
        return functools.reduce(lambda prev, e: prev & e, children)

    def field(self, children):
        return field_to_column(children[0].value, self.allowed_fields)

    def item(self, children):
        field, op, value = children
        if (field is m.TrackPlayed.start or field is m.TrackPlayed.synced_at) and not isinstance(value, datetime.datetime):
            raise QueryError("Datetime fields must be compared to an ISO 8601 datetime with a timezone")
        return pw_op(op, field, value)

    def operator(self, children):
        return OperatorType[children[0].type]

    def empty(self, children):
        return ""

    def datetime(self, children):
        try:
            return datetime.datetime.fromisoformat(children[0].value)
        except ValueError as e:
            raise QueryError(f"Invalid datetime '{children[0].value}'") from e


class SortTransformer(lark.Transformer):
    def __init__(self, allowed_fields):
        super().__init__()
        self.allowed_fields = allowed_fields

    def start(self, children):
        return children

    def field(self, children):
        return field_to_column(children[0].value, self.allowed_fields)

    def item_operator(self, children):
        op, value = children
        return pw_sortop(op, value)

    def item(self, children):
        return pw_sortop(SortOperatorType.ASC, children[0])

    def operator(self, children):
        return SortOperatorType[children[0].type]


@functools.cache
def _parser(grammar_filename: str) -> lark.Lark:
    return lark.Lark.open(grammar_filename, rel_to=__file__, parser="lalr")


def parse(grammar_filename: str, transformer: lark.Transformer, inp: str):
    try:
        tree = _parser(grammar_filename).parse(inp)
        return transformer.transform(tree)
    except lark.exceptions.UnexpectedInput as e:
        raise QueryError(f"Syntax error at position {e.column}") from e
    except lark.exceptions.VisitError as e:
        if isinstance(e.orig_exc, QueryError):
            raise e.orig_exc from e
        raise


def parseSearchQ(s: str | None, allowed_fields: typing.Collection[str]):
    if not s:
        return None
    return parse("search.lark", SearchTransformer(allowed_fields), s)


def parseSortQ(s: str | None, allowed_fields: typing.Collection[str]):
    if not s:
        return None
    return parse("sort.lark", SortTransformer(allowed_fields), s)
