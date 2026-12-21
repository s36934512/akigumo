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

it("keeps a directed edge for every VALUE of the same key in both graph views", () => {
    const conceptList = ["a", "k", "b", "c", "d"].map((id) => ({
        id,
        name: id,
    }));
    const valueList = ["b", "c", "d"].map((id) => ({
        id,
        entityType: "CONCEPT" as const,
    }));
    const compact = toRelationshipElements({
        conceptList,
        archiveList: [],
        relationshipList: [],
        statementList: [
            {
                id: "s",
                type: "old",
                subject: { id: "a", entityType: "CONCEPT" },
                keyConceptId: "k",
                valueList,
            },
        ],
    });
    const graph = mapResolverToElements(conceptList, [
        {
            statementId: "s",
            statementType: "old",
            participantList: [
                { conceptId: "a", role: "SUBJECT" },
                { conceptId: "k", role: "KEY" },
                ...valueList.map(({ id }) => ({
                    conceptId: id,
                    role: "VALUE" as const,
                })),
            ],
        },
    ]);
    expect(compact.edges).toHaveLength(3);
    expect(graph.edges).toHaveLength(5);
    for (const { id } of valueList) {
        const target = `CONCEPT:${id}`;
        expect(
            compact.edges.find((edge) => edge.data.target === target)?.data,
        ).toMatchObject({ source: "CONCEPT:a", label: "k", keyConceptId: "k" });
        expect(
            graph.edges.find((edge) => edge.data.target === target)?.data,
        ).toMatchObject({ source: "STATEMENT:s", label: "VALUE" });
    }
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
    expect(graph.nodes[1].data).toMatchObject({
        name: "concept",
        keyConceptId: "1",
    });
    expect(
        graph.edges.map((edge) => [edge.data.source, edge.data.target]),
    ).toEqual([
        ["CONCEPT:1", "STATEMENT:1"],
        ["STATEMENT:1", "CONCEPT:1"],
        ["STATEMENT:1", "CONCEPT:1"],
    ]);
    expect(graph.edges.map((edge) => edge.data["label"])).toEqual([
        "SUBJECT",
        "VALUE",
        "KEY",
    ]);
});
