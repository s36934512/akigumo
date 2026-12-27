import { expect, test } from "vitest";

import { RelationshipSchema } from "#app/modules/ontology/ontology-relationship/ontology-relationship.schema.js";
import { cypherQuery } from "#app/modules/ontology/ontology-relationship/ontology-relationship.cypher.js";

test("projects Neo4j relationship properties under the Archive relationship schema key", () => {
    const field = cypherQuery.match(/(\w+):\s*properties\(relationship\)/)?.[1];
    if (!field) throw new Error("Missing relationship properties projection");
    const relationship = RelationshipSchema.parse({
        id: "edge",
        type: "HAS_CONCEPT",
        source: { entityType: "ARCHIVE", id: "a" },
        target: { entityType: "CONCEPT", id: "c" },
        [field]: { weight: 1 },
    });
    expect(relationship.propertyMap).toEqual({ weight: 1 });
});
