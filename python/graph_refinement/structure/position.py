from collections import defaultdict
from itertools import pairwise

from fractional_indexing import FIError, generate_n_keys_between, validate_order_key

from ..core.errors import Code, GraphError, require
from .model import OpenPlacement, Placement, Position

MAX_POSITION_LENGTH = 128


def validate_position(value: str) -> None:
    require(
        isinstance(value, str) and value.isascii() and value.isalnum(),
        Code.INVALID_PLACEMENT_POSITION,
    )

    try:
        validate_order_key(value)
    except FIError:
        raise GraphError(Code.INVALID_PLACEMENT_POSITION, position=value) from None


def _resolve_gap(spec: Position, index_map: dict[str, int]) -> int:
    if spec.mode == "FIRST":
        return 0
    if spec.mode == "LAST":
        return len(index_map)

    anchor = spec.anchor_placement_id
    if (
        spec.mode not in ("BEFORE", "AFTER")
        or anchor is None
        or anchor not in index_map
    ):
        raise GraphError(Code.INVALID_PLACEMENT_POSITION, anchorPlacementId=anchor)

    return index_map[anchor] + int(spec.mode == "AFTER")


def _redistribute(
    fixed_ids: list[str],
    gap_map: dict[int, list[str]],
) -> dict[str, str]:
    """Preserve the final order when existing keys cannot be retained."""
    ordered_ids: list[str] = []
    for index, placement_id in enumerate(fixed_ids):
        ordered_ids.extend(gap_map.get(index, ()))
        ordered_ids.append(placement_id)
    ordered_ids.extend(gap_map.get(len(fixed_ids), ()))

    try:
        keys = generate_n_keys_between(None, None, len(ordered_ids))
    except (FIError, RecursionError):
        raise GraphError(Code.INVALID_PLACEMENT_POSITION) from None

    return dict(zip(ordered_ids, keys, strict=True))


def allocate_positions(
    retained: list[Placement],
    opening_list: list[OpenPlacement],
) -> dict[str, str]:
    """Resolve anchors against retained siblings and openings with explicit keys."""
    fixed_map = {item.placement_id: item.position for item in retained}
    relative: list[tuple[str, Position]] = []

    for item in opening_list:
        if isinstance(item.position, str):
            fixed_map[item.placement_id] = item.position
        else:
            require(
                isinstance(item.position, Position), Code.INVALID_PLACEMENT_POSITION
            )
            relative.append((item.placement_id, item.position))

    for value in fixed_map.values():
        validate_position(value)

    # Stable ties keep retained siblings before openings with the same key.
    fixed_ids = sorted(fixed_map, key=fixed_map.__getitem__)
    index_map = {placement_id: i for i, placement_id in enumerate(fixed_ids)}
    gap_map: dict[int, list[str]] = defaultdict(list)

    # All requests in one gap share a single allocation in plan order.
    for placement_id, spec in relative:
        gap_map[_resolve_gap(spec, index_map)].append(placement_id)

    if any(len(key) > MAX_POSITION_LENGTH for key in fixed_map.values()) or any(
        fixed_map[left] == fixed_map[right] for left, right in pairwise(fixed_ids)
    ):
        return _redistribute(fixed_ids, gap_map)

    result = fixed_map.copy()
    for gap, group in gap_map.items():
        lower = fixed_map[fixed_ids[gap - 1]] if gap else None
        upper = fixed_map[fixed_ids[gap]] if gap < len(fixed_ids) else None

        try:
            keys = generate_n_keys_between(lower, upper, len(group))
        except (FIError, RecursionError):
            return _redistribute(fixed_ids, gap_map)

        if any(len(key) > MAX_POSITION_LENGTH for key in keys):
            return _redistribute(fixed_ids, gap_map)

        result.update(zip(group, keys, strict=True))

    return result
