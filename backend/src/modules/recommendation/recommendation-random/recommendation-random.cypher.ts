import {
    hasArchivePlacement,
    isActivePlacement,
} from "#app/modules/graph/cypher/archive.js";
import { hasArchiveConcept } from "#app/modules/graph/cypher/concept.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";

export const candidateQuery = `
    MATCH (p)-[r:CONTAINS]->(a:Archive)
    WHERE ${isActiveNode("a")} AND ${isActivePlacement("p", "r")}
    AND r.position IS NOT NULL
    AND ($parentId IS NULL OR (p:Archive AND p.id=$parentId
        AND ${hasArchivePlacement("p", "owner", "edge")}))
    AND ($conceptId IS NULL OR ${hasArchiveConcept("a", "s", "c", { parameter: "conceptId" }, { conceptState: "cs", key: "k", keyState: "ks", value: "v", valueState: "vs" })})
    WITH a,head(collect({placementId:r.placementId,parentId:p.id,position:r.position})) AS placement
    RETURN a.id AS id,placement,[(a)-[:DISPLAY_AS]->(f:File)|f.id][0] AS currentFileId
`;
