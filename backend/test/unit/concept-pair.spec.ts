import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { prepareArchiveConceptPair } from "#app/modules/archive/archive-concept-pair/archive-concept-pair.preparation.js";
import { RequestSchema as archiveRequest } from "#app/modules/archive/archive-concept-pair/archive-concept-pair.schema.js";
import { RequestSchema as conceptRequest } from "#app/modules/ontology/ontology-pair/ontology-pair.schema.js";
import { prepareConceptPair } from "#app/modules/ontology/ontology-pair/ontology-pair.preparation.js";

const targetList = [
    {
        kind: "Archive",
        schema: archiveRequest,
        prepare: prepareArchiveConceptPair,
    },
    { kind: "Concept", schema: conceptRequest, prepare: prepareConceptPair },
];

test("Concept removal requires explicit value IDs and a statement version for targeted changes", () => {
    const targetId = randomUUID();
    const removeValueIdList = [randomUUID(), randomUUID()];
    const retireStatementId = "12-0-0";
    const task = {
        targetId,
        pairList: [],
        retireStatementId,
        removeValueIdList,
    };
    for (const change of [
        { retireStatementId: undefined },
        { removeValueIdList: [] },
        { removeValueIdList: ["invalid"] },
    ]) {
        expect(conceptRequest.safeParse([{ ...task, ...change }]).success).toBe(
            false,
        );
    }
    expect(prepareConceptPair(conceptRequest.parse([task]))).toEqual({
        conceptPool: [],
        pairAssociationList: [
            {
                targetId,
                retireStatementId,
                removeValueIdList,
                conceptPairList: [],
            },
        ],
    });
    expect(archiveRequest.parse([task])[0]).not.toHaveProperty(
        "removeValueIdList",
    );
});

test.each(targetList)(
    "$kind pairs reuse a key and value across targets and preserve existing identities",
    ({ schema, prepare }) => {
        const first = randomUUID(),
            second = randomUUID(),
            existing = randomUUID();
        const key = { name: "Season" },
            value = { name: "Autumn", metadata: { rank: 1 } };
        const input = schema.parse([
            {
                targetId: first,
                pairList: [
                    { statement: key, value: [value, { id: existing }] },
                ],
            },
            {
                targetId: second,
                pairList: [
                    { statement: key, value: [value] },
                    { statement: { id: existing }, value: [value] },
                ],
            },
        ]);
        const result = prepare(input);
        expect(result.conceptPool).toHaveLength(2);
        const keyId = result.conceptPool.find((c) => c.name === "Season")!.id;
        const valueId = result.conceptPool.find((c) => c.name === "Autumn")!.id;
        expect(new Set([keyId, valueId, existing]).size).toBe(3);
        expect(result.pairAssociationList).toEqual([
            {
                targetId: first,
                conceptPairList: [
                    {
                        keyConceptId: keyId,
                        valueConceptIdList: [valueId, existing],
                    },
                ],
            },
            {
                targetId: second,
                conceptPairList: [
                    { keyConceptId: keyId, valueConceptIdList: [valueId] },
                    { keyConceptId: existing, valueConceptIdList: [valueId] },
                ],
            },
        ]);
    },
);
test.each(targetList)(
    "$kind pairs reject empty values and ambiguous or blank statement keys",
    ({ schema }) => {
        for (const pair of [
            { statement: { id: randomUUID() }, value: [] },
            {
                statement: { id: randomUUID(), name: "x" },
                value: [{ name: "ok" }],
            },
            { statement: { name: " " }, value: [{ name: "ok" }] },
        ])
            expect(
                schema.safeParse([{ targetId: randomUUID(), pairList: [pair] }])
                    .success,
            ).toBe(false);
    },
);
test.each(targetList)(
    "$kind empty batch cannot create a phantom statement",
    ({ prepare }) => {
        expect(prepare([])).toEqual({
            conceptPool: [],
            pairAssociationList: [],
        });
    },
);
