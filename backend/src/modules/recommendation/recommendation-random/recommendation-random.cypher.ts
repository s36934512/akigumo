import {
    hasArchivePlacement,
    isActivePlacement,
} from "#app/modules/graph/cypher/archive.js";
import { hasArchiveConcept } from "#app/modules/graph/cypher/concept.js";

export const candidateQuery = `
    MATCH (p)-[r:CONTAINS]->(a:Archive)
    WHERE ${isActivePlacement("p", "r")}
    AND r.position IS NOT NULL
    AND ($collectionId IS NULL OR (p:Collection AND p.id=$collectionId
        AND ${hasArchivePlacement("p", "owner", "edge")}))
    AND ($conceptId IS NULL OR ${hasArchiveConcept("a", "s", "c", { parameter: "conceptId" })})
    WITH a,head(collect({parentId:p.id,position:r.position})) AS placement
    RETURN a.id AS id,placement,[(a)-[:DISPLAY_AS]->(f:File)|f.id][0] AS currentFileId
`;
