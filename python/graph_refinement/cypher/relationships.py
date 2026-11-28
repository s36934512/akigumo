from typing import LiteralString


def merge_contains(
    parent_var: LiteralString = "parent",
    child_var: LiteralString = "child",
) -> LiteralString:
    return f"""
    MERGE ({parent_var})-[:CONTAINS]->({child_var})
    """
