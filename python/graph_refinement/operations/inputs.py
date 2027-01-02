from typing import Any

from ..core.context import Row, check_id
from ..core.errors import Code, GraphError, require


def field(row: Row, key: str) -> Any:
    if not isinstance(row, dict) or row.get(key) is None:
        raise GraphError(
            Code.INVALID_OPERATION,
            reason="MISSING_REQUIRED_FIELD",
            field=key,
        )

    return row[key]


def obj(value: object) -> Row:
    if not isinstance(value, dict):
        raise GraphError(
            Code.INVALID_OPERATION,
            reason="INVALID_OBJECT",
        )

    return value


def _list(value: object, *, empty: bool) -> list[Any]:
    if not isinstance(value, list):
        raise GraphError(
            Code.INVALID_OPERATION,
            reason="INVALID_LIST",
        )

    require(
        empty or bool(value),
        Code.INVALID_OPERATION,
        reason="EMPTY_LIST",
    )

    return value


def rows(value: object, *, empty: bool = False) -> list[Row]:
    item_list = _list(value, empty=empty)

    return [obj(item) for item in item_list]


def ids(value: object, *, empty: bool = False) -> list[str]:
    item_list = _list(value, empty=empty)
    id_list = [check_id(item) for item in item_list]

    require(
        len(id_list) == len(set(id_list)),
        Code.INVALID_OPERATION,
        reason="DUPLICATE_ID",
    )

    return id_list
