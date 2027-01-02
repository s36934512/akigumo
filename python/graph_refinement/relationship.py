"""Shared version metadata. Domain repositories own endpoints and payloads."""

from enum import StrEnum
from typing import Final, LiteralString

from .core.context import GraphContext, Row, check_id, new_id
from .core.errors import Code, GraphError, require


class Relation(StrEnum):
    CONTAINS = "CONTAINS"
    HAS_STATE = "HAS_STATE"
    DISPLAY_AS = "DISPLAY_AS"
    DISPLAY_AS_HISTORY = "DISPLAY_AS_HISTORY"
    COVER = "COVER"
    TRASHED = "TRASHED"


# DISPLAY_AS transitions to DISPLAY_AS_HISTORY in ContentRepository.publish().
_CLOSE_MATCH: Final[dict[Relation, LiteralString]] = {
    Relation.CONTAINS: "MATCH ()-[r:CONTAINS {versionId: item.versionId}]->()",
    Relation.HAS_STATE: "MATCH ()-[r:HAS_STATE {versionId: item.versionId}]->()",
    Relation.COVER: "MATCH ()-[r:COVER {versionId: item.versionId}]->()",
    Relation.TRASHED: "MATCH ()-[r:TRASHED {versionId: item.versionId}]->()",
}


def new_version(ctx: GraphContext) -> Row:
    revision = ctx.revision
    require(type(revision) is int and revision > 0, Code.GRAPH_INVARIANT_VIOLATION)
    return {"versionId": new_id(), "validFromRevision": revision}


def is_current(version: Row) -> bool:
    return version.get("validToRevision") is None


def validate_version(
    version: Row,
    expected: str | None = None,
    code: Code = Code.GRAPH_INVARIANT_VIOLATION,
    *,
    historical: bool = False,
) -> None:
    """Validate a current version or a historical interval [start, end)."""
    raw_id = version.get("versionId")
    if not isinstance(raw_id, str):
        raise GraphError(code)

    version_id = check_id(raw_id, code)
    start = version.get("validFromRevision")
    if type(start) is not int or start <= 0:
        raise GraphError(code, versionId=version_id)

    if historical:
        end = version.get("validToRevision")
        require(type(end) is int and end > start, code, versionId=version_id)
    else:
        require(is_current(version), code, versionId=version_id)

    if expected is not None:
        require(
            expected == version_id,
            code,
            expectedVersionId=expected,
            versionId=version_id,
        )


async def close_versions(
    ctx: GraphContext,
    relation: Relation,
    version_list: list[Row],
    code: Code = Code.GRAPH_INVARIANT_VIOLATION,
) -> None:
    """Close each requested version exactly once in the current graph transaction."""
    require(
        isinstance(relation, Relation) and relation in _CLOSE_MATCH,
        Code.GRAPH_INVARIANT_VIOLATION,
    )
    if not version_list:
        return

    revision = ctx.revision
    require(type(revision) is int and revision > 0, Code.GRAPH_INVARIANT_VIOLATION)
    seen_set: set[str] = set()
    batch: list[Row] = []

    for version in version_list:
        validate_version(version, code=code)
        version_id = version["versionId"]
        start = version["validFromRevision"]
        require(
            version_id not in seen_set and start < revision, code, versionId=version_id
        )
        seen_set.add(version_id)
        batch.append({"versionId": version_id, "validFromRevision": start})

    # One duplicate must not mask a missing version in the total write count.
    # Gate the entire batch before SET. GraphContext.write checks the returned count.
    query: LiteralString = (
        "UNWIND $batch AS item\n"
        + _CLOSE_MATCH[relation]
        + """
        WITH item, collect(r) AS matches
        WHERE size(matches) = 1

        WITH item, head(matches) AS edge
        WHERE edge.validToRevision IS NULL
            AND edge.validFromRevision = item.validFromRevision
            AND edge.validFromRevision < $revision

        WITH collect(edge) AS edges
        WHERE size(edges) = size($batch)

        UNWIND edges AS r

        SET r.validToRevision = $revision
        
        RETURN count(r)
        """
    )
    await ctx.write(query, batch, code)
