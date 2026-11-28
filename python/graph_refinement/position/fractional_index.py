from fractional_indexing import (
    generate_key_between,
    generate_n_keys_between,
)


def generate_position(
    lower: str | None,
    upper: str | None,
) -> str:
    return generate_key_between(lower, upper)


def generate_positions(
    count: int,
    lower: str | None = None,
    upper: str | None = None,
) -> list[str]:
    return generate_n_keys_between(
        lower,
        upper,
        count,
    )
