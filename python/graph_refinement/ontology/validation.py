from ..core.context import GraphContext
from ..core.errors import Code, require


async def validate_entities(
    ctx: GraphContext, archive_set: set[str], concept_set: set[str]
) -> None:
    result = await ctx.read(
        """
        UNWIND $archives AS id MATCH (a:Archive {id:id})-[h:HAS_STATE]->(:EntityState)
        WHERE NOT a:Trashed AND h.validToRevision IS NULL RETURN id,'Archive' AS kind
        UNION ALL
        UNWIND $concepts AS id MATCH (c:Concept {id:id})-[h:HAS_STATE]->(:EntityState)
        WHERE NOT c:Delete AND h.validToRevision IS NULL RETURN id,'Concept' AS kind
    """,
        archives=sorted(archive_set),
        concepts=sorted(concept_set),
    )
    for kind, expected, code in (
        ("Archive", archive_set, Code.ARCHIVE_NOT_ACTIVE),
        ("Concept", concept_set, Code.ENTITY_STATE_CONFLICT),
    ):
        found = [r["id"] for r in result if r["kind"] == kind]
        require(
            sorted(found) == sorted(expected),
            code,
            entityIdList=sorted(expected - set(found)),
        )
