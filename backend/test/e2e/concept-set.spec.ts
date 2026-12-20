import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { sseStream } from "#app/infrastructure/sse/sse.js";
import { seedArchive, seedPlacement } from "../support/archive.js";
import { useBackend } from "../support/http.js";

const { get, send, submit } = useBackend();
const path = "/archive/concept/batch";

test("rejects empty, conflicting, duplicate archive and missing targets before dispatch", async () => {
    const id = randomUUID();
    const item = { archiveId: randomUUID(), addConceptIdList: [id], removeConceptIdList: [] };
    for (const changeList of [
        [],
        [item, item],
        [{ ...item, addConceptIdList: [] }],
        [{ ...item, removeConceptIdList: [id.toUpperCase()] }],
    ]) {
        expect((await send(path, { changeList }, "PATCH")).status).toBe(400);
    }
    expect((await send(path, { changeList: [item] }, "PATCH")).status).toBe(404);
    expect(await prisma.workflowState.count()).toBe(0);
});

test("commits mixed edits idempotently and rolls back missing graph endpoints", async () => {
    const first = await seedArchive("First");
    const second = await seedArchive("Second");
    await seedPlacement(null, first, "a0");
    await seedPlacement(null, second, "a1");
    const [a, b, c, missing] = Array.from({ length: 4 }, () => randomUUID());
    await prisma.concept.createMany({ data: [a, b, c, missing].map((id) => ({ id, name: id })) });
    await driver.executeQuery(
        `
        MATCH (first:Archive {id:$first})
        CREATE (a:Concept {id:$a}), (:Concept {id:$b}), (c:Concept {id:$c}),
            (first)-[:HAS_CONCEPT]->(a), (first)-[:HAS_CONCEPT]->(a),
            (first)-[:HAS_CONCEPT]->(c)
    `,
        { first, a, b, c },
    );
    const changeList = [
        { archiveId: first, addConceptIdList: [b, b], removeConceptIdList: [a, a] },
        { archiveId: second, addConceptIdList: [a], removeConceptIdList: [b] },
    ];
    async function checkResult(id: string, status: string) {
        expect(await (await get(path + "/" + id)).json()).toEqual({ status });
        const { records } = await driver.executeQuery(
            `
            MATCH (a:Archive)-[:HAS_CONCEPT]->(c:Concept)
            WHERE a.id IN $archiveIdList RETURN a.id, c.id
        `,
            { archiveIdList: [first, second] },
        );
        expect(records.map((row) => [row.get(0), row.get(1)]).sort()).toEqual(
            [
                [first, b],
                [first, c],
                [second, a],
            ].sort(),
        );
    }
    const cursor = await sseStream.getLatestId();
    const expectedEventList = [];
    for (let index = 0; index < 2; index++) {
        const state = await submit(path, { changeList }, "PATCH");
        await checkResult(state.id, "SUCCESS");
        expectedEventList.push({
            type: "GRAPH_CHANGED",
            payload: {
                association: {
                    workflowId: state.id,
                    archiveIdList: [first, second],
                    conceptIdList: [b, a],
                },
            },
        });
    }
    const failed = await submit(
        path,
        {
            changeList: [
                { archiveId: first, addConceptIdList: [a], removeConceptIdList: [b] },
                { archiveId: second, addConceptIdList: [missing], removeConceptIdList: [] },
            ],
        },
        "PATCH",
    );
    await checkResult(failed.id, "FAILED");
    const eventList = await sseStream.readAfter(cursor ?? undefined);
    expect(eventList.map((entry) => JSON.parse(entry.message))).toMatchObject(expectedEventList);
});
