import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { sseStream } from "#app/infrastructure/sse/sse.js";
import { ResponseSchema as relationshipResponse } from "#app/modules/ontology/ontology-relationship/ontology-relationship.schema.js";
import { ResponseSchema as resolverResponse } from "#app/modules/ontology/ontology-resolver/ontology-resolver.schema.js";
import { searchConcept } from "#app/modules/search/index/ontology/ontology-index.service.js";

import { seedArchive } from "../support/archive.js";
import { useBackend } from "../support/http.js";

const { send, submit } = useBackend();

test("register, re-register and delete converge across SQL, graph and search", async () => {
    const name = "Altostratus" + randomUUID().replaceAll("-", "");
    for (let i = 0; i < 2; i++)
        expect((await submit("/ontology/registry", [{ name }])).status).toBe(
            "SUCCESS",
        );
    const conceptList = await prisma.concept.findMany({ where: { name } });
    expect(conceptList).toHaveLength(1);
    const id = conceptList[0].id;
    async function readGraph() {
        const { records } = await driver.executeQuery(
            "MATCH (c:Concept {id:$id}) RETURN c:Delete AS deleted",
            { id },
        );
        return records.map((record) => record.get("deleted"));
    }
    async function search() {
        const response = await send("/search", {
            keyword: name,
            targetList: ["CONCEPT"],
        });
        expect(response.status).toBe(200);
        return response.json();
    }
    expect(await readGraph()).toEqual([false]);
    await expect.poll(search, { timeout: 10000 }).toMatchObject({
        archive: { resultList: [] },
        concept: { resultList: [{ id }] },
    });
    expect(
        await prisma.searchSyncOutbox.count({ where: { entityId: id } }),
    ).toBe(1);
    expect(
        (await submit("/ontology", { conceptIdList: [id] }, "DELETE")).status,
    ).toBe("SUCCESS");
    expect(await readGraph()).toEqual([true]);
    expect(await prisma.concept.findUnique({ where: { id } })).toMatchObject({
        deletedAt: expect.any(Date),
    });
    const response = await send("/ontology/query", { search: name });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
        conceptList: [],
        pagination: { total: 0 },
    });
    await expect.poll(search, { timeout: 10000 }).toMatchObject({
        concept: { resultList: [] },
    });
    // SQL filtering can hide a stale index entry before the worker removes it.
    await expect
        .poll(async () => (await searchConcept(name, { limit: 1, offset: 0 })).hits, {
            timeout: 10000,
        })
        .toEqual([]);
});
test.each(["Archive", "Concept"])(
    "pair updates on %s version the same key with the correct VALUE set",
    async (kind) => {
        let targetId: string;
        if (kind === "Archive") {
            targetId = await seedArchive("Subject");
        } else {
            expect(
                (await submit("/ontology/registry", [{ name: "Subject" }]))
                    .status,
            ).toBe("SUCCESS");
            targetId = (
                await prisma.concept.findFirstOrThrow({
                    where: { name: "Subject" },
                })
            ).id;
        }
        const path =
            kind === "Archive" ? "/archive/concept-pair" : "/ontology/pair";
        const pair = (statement: object, name: string) =>
            submit(path, [
                { targetId, pairList: [{ statement, value: [{ name }] }] },
            ]);
        expect((await pair({ name: "Season" }, "Autumn")).status).toBe(
            "SUCCESS",
        );
        const key = await prisma.concept.findFirstOrThrow({
            where: { name: "Season" },
        });
        expect((await pair({ id: key.id }, "Winter")).status).toBe("SUCCESS");
        const { records } = await driver.executeQuery(
            `MATCH ({id:$targetId})-[:WITH]->(s:Statement)-[:ABOUT_KEY]->(:Concept {id:$keyId})
 MATCH (s)-[:WITH]->(v:Concept)
 RETURN v.name AS value,s.validTo IS NULL AS active ORDER BY value,active`,
            { targetId, keyId: key.id },
        );
        expect(records.map((record) => record.toObject())).toEqual([
            { value: "Autumn", active: false },
            ...(kind === "Concept" ? [{ value: "Autumn", active: true }] : []),
            { value: "Winter", active: true },
        ]);
        expect(await prisma.concept.count({ where: { name: "Season" } })).toBe(
            1,
        );
    },
);
test("resolver ROOT returns the discriminated response declared by OpenAPI", async () => {
    const response = await send("/ontology/resolver", {
        operation: "ROOT",
        isolated: {},
        keyOnly: {},
    });
    expect(response.status).toBe(200);
    const result = resolverResponse.parse(await response.json());
    expect(result).toMatchObject({
        operation: "ROOT",
        data: {
            isolated: { nodeList: [], pagination: { total: 0 } },
            keyOnly: { nodeList: [], pagination: { total: 0 } },
        },
    });
});

test("Concept pairs version only the selected statement and refresh all three roles", async () => {
    const nameList = ["Alias", "Country", "Located in", "Place", "Region"];
    expect(
        (
            await submit(
                "/ontology/registry",
                nameList.map((name) => ({ name })),
            )
        ).status,
    ).toBe("SUCCESS");
    const [alias, country, key, place, region] = (
        await prisma.concept.findMany({
            where: { name: { in: nameList } },
            orderBy: { name: "asc" },
        })
    ).map((item) => item.id);
    expect(
        (
            await submit("/ontology/equivalence", {
                action: "add",
                itemList: [{ sourceId: place, targetId: alias }],
            })
        ).status,
    ).toBe("SUCCESS");
    const path = "/ontology/pair";
    const create = (targetId: string, keyId: string, valueId: string) => ({
        targetId,
        pairList: [{ statement: { id: keyId }, value: [{ id: valueId }] }],
    });
    const retire = (targetId: string, retireStatementId: string) => ({
        targetId,
        retireStatementId,
        pairList: [],
    });
    async function read(conceptId: string, includeEquivalent = false) {
        const response = await send("/ontology/relationship", {
            conceptId,
            includeEquivalent,
        });
        return relationshipResponse.parse(await response.json()).statementList;
    }
    async function explore(conceptId: string) {
        const response = await send("/ontology/resolver", {
            operation: "NEIGHBORS",
            conceptId,
        });
        const result = resolverResponse.parse(await response.json());
        if (result.operation !== "NEIGHBORS")
            throw new Error("Expected neighbors");
        return result.data.statementList;
    }
    const original = create(place, key, country);
    expect((await submit(path, [create(alias, key, region)])).status).toBe(
        "SUCCESS",
    );
    const aliasList = await read(alias);
    const cursor = await sseStream.getLatestId();
    expect((await submit(path, [original])).status).toBe("SUCCESS");
    const [first] = await read(place);
    expect(first).toMatchObject({
        subject: { id: place, entityType: "CONCEPT" },
        keyConceptId: key,
        valueList: [{ id: country, entityType: "CONCEPT" }],
    });
    expect(await read(country)).toEqual([first]);
    expect(await read(key)).toHaveLength(2);
    expect(await read(place, true)).toHaveLength(2);
    expect((await submit(path, [original])).status).toBe("SUCCESS");
    const activeList = await read(place);
    expect(activeList).toHaveLength(1);
    const [active] = activeList;
    expect(active.id).toBe(first.id);
    expect((await submit(path, [retire(alias, active.id)])).status).toBe(
        "FAILED",
    );
    expect(
        (
            await submit(path, [
                retire(place, active.id),
                create(country, region, randomUUID()),
            ])
        ).status,
    ).toBe("FAILED");
    expect(await read(place)).toEqual([active]);
    expect(
        (
            await submit(path, [
                retire(place, active.id),
                create(country, region, place),
            ])
        ).status,
    ).toBe("SUCCESS");
    const [edited] = await read(place);
    expect((await submit(path, [retire(place, first.id)])).status).toBe(
        "FAILED",
    );
    expect(await explore(place)).toEqual([
        expect.objectContaining({
            statementId: edited.id,
            participantList: expect.arrayContaining([
                { conceptId: country, role: "SUBJECT" },
                { conceptId: region, role: "KEY" },
                { conceptId: place, role: "VALUE" },
            ]),
        }),
    ]);
    expect(await read(key)).toEqual(aliasList);
    expect((await submit(path, [retire(country, edited.id)])).status).toBe(
        "SUCCESS",
    );
    expect(await read(place)).toEqual([]);
    expect(await explore(country)).toEqual([]);
    expect(await read(alias)).toEqual(aliasList);
    expect(await read(place, true)).toEqual(aliasList);
    const root = resolverResponse.parse(
        await (
            await send("/ontology/resolver", {
                operation: "ROOT",
                isolated: {},
                keyOnly: {},
            })
        ).json(),
    );
    if (root.operation !== "ROOT") throw new Error("Expected root");
    expect(root.data.isolated.nodeList.map((item) => item.id).sort()).toEqual(
        [place, country].sort(),
    );
    expect(root.data.keyOnly.nodeList.map((item) => item.id)).toEqual([key]);
    const eventList = await sseStream.readAfter(cursor ?? undefined);
    expect(eventList.map((entry) => JSON.parse(entry.message))).toMatchObject(
        Array.from({ length: 4 }, () => ({
            type: "GRAPH_CHANGED",
            payload: {},
        })),
    );
});

test("Concept VALUE deltas merge, edit and remove only the requested triples", async () => {
    const nameList = ["A", "B", "C", "D", "E", "K", "L"];
    expect(
        (
            await submit(
                "/ontology/registry",
                nameList.map((name) => ({ name })),
            )
        ).status,
    ).toBe("SUCCESS");
    const [a, b, c, d, e, k, l] = (
        await prisma.concept.findMany({ orderBy: { name: "asc" } })
    ).map((item) => item.id);
    expect(
        (
            await submit("/ontology/equivalence", {
                action: "add",
                itemList: [{ sourceId: b, targetId: e }],
            })
        ).status,
    ).toBe("SUCCESS");
    const pair = (id: string, valueList: string[]) => ({
        statement: { id },
        value: valueList.map((id) => ({ id })),
    });
    const path = "/ontology/pair";
    async function change(
        pairList: ReturnType<typeof pair>[],
        retireStatementId?: string,
        removeValueIdList?: string[],
    ) {
        const result = await submit(path, [
            { targetId: a, pairList, retireStatementId, removeValueIdList },
        ]);
        expect(result.status).toBe("SUCCESS");
    }
    async function checkValues(keyId: string, expectedList: string[]) {
        const response = await send("/ontology/relationship", { conceptId: a });
        const statementList = relationshipResponse
            .parse(await response.json())
            .statementList.filter((item) => item.keyConceptId === keyId);
        expect(statementList).toHaveLength(expectedList.length ? 1 : 0);
        const [statement] = statementList;
        expect(
            statement?.valueList.map((item) => item.id).sort() ?? [],
        ).toEqual([...expectedList].sort());
        return statement?.id;
    }
    await change([pair(k, [b])]);
    const firstId = await checkValues(k, [b]);
    await change([pair(k, [c])]);
    const secondId = await checkValues(k, [b, c]);
    await change([pair(k, [b, b]), pair(k, [c])]);
    expect(await checkValues(k, [b, c])).toBe(secondId);
    const history = await driver.executeQuery(
        "MATCH (:Concept {id:$a})-[:WITH]->(s:Statement) RETURN s.id AS id",
        { a },
    );
    expect(history.records.map((record) => record.get("id")).sort()).toEqual(
        [firstId, secondId].sort(),
    );
    for (const id of [a, b, c, k]) {
        const response = await send("/ontology/resolver", {
            operation: "NEIGHBORS",
            conceptId: id,
        });
        const result = resolverResponse.parse(await response.json());
        if (result.operation !== "NEIGHBORS")
            throw new Error("Expected neighbors");
        expect(result.data.statementList).toEqual([
            expect.objectContaining({
                statementId: secondId,
                participantList: expect.arrayContaining([
                    { conceptId: a, role: "SUBJECT" },
                    { conceptId: k, role: "KEY" },
                    { conceptId: b, role: "VALUE" },
                    { conceptId: c, role: "VALUE" },
                ]),
            }),
        ]);
    }
    for (const removeValueIdList of [undefined, [b, e]]) {
        expect(
            (
                await submit(path, [
                    {
                        targetId: a,
                        pairList: [],
                        retireStatementId: secondId,
                        removeValueIdList,
                    },
                ])
            ).status,
        ).toBe("FAILED");
    }
    await change([], secondId, [b]);
    await checkValues(k, [c]);
    await change([pair(k, [b, d, d])]);
    const thirdId = await checkValues(k, [b, c, d]);
    await change([pair(k, [e])], thirdId, [c]);
    const fourthId = await checkValues(k, [b, d, e]);
    await change([pair(l, [d])], fourthId, [d]);
    const fifthId = await checkValues(k, [b, e]);
    await checkValues(l, [d]);
    await change([], fifthId, [b, e]);
    await checkValues(k, []);
    await checkValues(l, [d]);
});
