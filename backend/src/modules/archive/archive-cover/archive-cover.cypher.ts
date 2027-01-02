import {
    isActiveContains,
    isVisibleArchive,
} from "#app/modules/graph/cypher/archive.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";
import { isActiveRelationship } from "#app/modules/graph/cypher/relationship.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

const ownerMatch = `
    MATCH (owner:Archive {id:$archiveId})
    WHERE NOT owner:FileContainer
        AND ${isVisibleArchive("owner", "parent", "placement")}
`;

const imageMatch = `
    MATCH (container)-[h:HAS_STATE]->(state:EntityState)
    WHERE ${isCurrentState("h")}

    MATCH (container)-[display:DISPLAY_AS]->(file:File)
    WHERE ${isActiveRelationship("display")}
`;

const imageProjection = `
    {
        containerId: container.id,
        name: coalesce(state.name, container.id),
        fileId: file.id
    }
`;

export const readCover = `
    ${ownerMatch}

    RETURN COLLECT {
        MATCH (owner)-[cover:COVER]->(container:Archive:FileContainer)
        WHERE ${isActiveRelationship("cover")}
            AND ${isVisibleArchive("container", "containerParent", "containerPlacement")}

        ${imageMatch}

        WITH container, state, file, cover
        ORDER BY cover.position, container.id

        RETURN ${imageProjection} AS item
    } AS coverList
`;

export const readCandidates = `
    ${ownerMatch}

    MATCH path =
        (owner)-[:CONTAINS*1..]->(container:Archive:FileContainer)
    WHERE all(edge IN relationships(path)
        WHERE ${isActiveContains("edge")}
    )
        AND all(node IN nodes(path)
            WHERE ${isActiveNode("node")}
        )

    WITH container,
        min([
            edge IN relationships(path) |
            [edge.position, endNode(edge).id]
        ]) AS placement

    ${imageMatch}

    WITH container, state, file, placement
    ORDER BY placement, container.id

    RETURN ${imageProjection} AS item
`;
