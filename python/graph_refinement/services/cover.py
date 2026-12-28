from neo4j import AsyncManagedTransaction


def get_cover_image_ids(item_list: list[dict]) -> list[str]:
    return [item["archiveId"] for item in item_list if item.get("isCoverImage")]


async def initialize_cover(
    tx: AsyncManagedTransaction, image_list: list[str], import_id: str | None = None
) -> None:
    """Run under the pipeline's archive data lock, after placements are written."""
    if not image_list:
        return
    await tx.run(
        """
        UNWIND $imageList AS id
        MATCH (owner:Archive)-[edge:CONTAINS]->(image:Archive:FileContainer {id:id})
        WHERE (owner:Work OR owner:Series OR owner:Collection)
          AND edge.deletedAt IS NULL
          AND coalesce(owner._coverInitialized, false) = false
          AND NOT EXISTS { (owner)-[:COVER]->() }
        WITH owner, image ORDER BY edge.position, image.id
        WITH owner, head(collect(image)) AS selected
        SET owner._coverInitialized = true
        CREATE (owner)-[:COVER {position:0}]->(selected)
        """,
        imageList=image_list,
    )
    if import_id:
        # A work and its import destination are part of the same upload.
        await tx.run(
            """
            MATCH (owner:Archive {id:$id})-[edge:CONTAINS]->(work:Work)
                  -[cover:COVER]->(image:FileContainer)
            WHERE edge.deletedAt IS NULL AND image.id IN $imageList
              AND coalesce(owner._coverInitialized, false) = false
              AND NOT EXISTS { (owner)-[:COVER]->() }
            WITH owner, image ORDER BY edge.position, work.id, cover.position LIMIT 1
            SET owner._coverInitialized = true
            CREATE (owner)-[:COVER {position:0}]->(image)
            """,
            id=import_id,
            imageList=image_list,
        )
