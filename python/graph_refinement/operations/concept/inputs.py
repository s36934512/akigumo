from ...core.context import Row, check_id
from ...core.errors import Code, require
from ..inputs import field, ids, rows


def creation_list(value: object) -> list[Row]:
    """Validate the shared input for concept creation and statement tasks."""
    item_list = rows(value, empty=True)
    ids([item.get("conceptId") for item in item_list], empty=True)

    for item in item_list:
        check_id(item.get("stateId"))
        for key in ("name", "stateCreatedAt"):
            text = field(item, key)
            require(
                isinstance(text, str) and bool(text.strip()), Code.INVALID_OPERATION
            )

    return item_list
