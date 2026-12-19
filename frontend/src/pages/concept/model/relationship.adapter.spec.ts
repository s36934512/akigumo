import {
    mapResolverToElements,
    toRelationshipElements,
} from "./relationship.adapter";

it("keeps entity namespaces, direct orientation, properties and statement values separate", () => {
    const archive = { id: "same", entityType: "ARCHIVE" } as const;
    const concept = { id: "same", entityType: "CONCEPT" } as const;
    const graph = toRelationshipElements({
        conceptList: [
            { id: "same", name: "value", metadata: { id: "other" } },
            { id: "key", name: "author" },
        ],
        archiveList: [{ id: "same", name: "archive" }],
        relationshipList: [
            {
                id: "r",
                type: "HAS_CONCEPT",
                source: archive,
                target: concept,
                propertyMap: { weight: 3 },
            },
        ],
        statementList: [
            {
                id: "s",
                subject: archive,
                type: "tag",
                keyConceptId: "key",
                valueList: [concept],
            },
        ],
    });
    expect(graph.nodes).toHaveLength(3);
    expect(graph.edges.map((edge) => edge.data)).toEqual([
        expect.objectContaining({
            source: "ARCHIVE:same",
            target: "CONCEPT:same",
            label: "author",
            edgeType: "STATEMENT",
        }),
        expect.objectContaining({
            source: "ARCHIVE:same",
            target: "CONCEPT:same",
            properties: { weight: 3 },
            edgeType: "DIRECT",
        }),
    ]);
});

it("deduplicates resolver pages without collapsing distinct participant roles", () => {
    const concept = { id: "1", name: "concept" };
    const graph = mapResolverToElements(
        [concept, concept],
        [
            {
                statementId: "1",
                statementType: "tag",
                participantList: [
                    { conceptId: "1", role: "SUBJECT" },
                    { conceptId: "1", role: "VALUE" },
                    { conceptId: "1", role: "KEY" },
                ],
            },
        ],
    );
    expect(graph.nodes).toHaveLength(2);
    expect(graph.edges.map((edge) => edge.data["label"])).toEqual([
        "SUBJECT",
        "VALUE",
        "KEY",
    ]);
});
