import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { ResponseSchema as resolverResponse } from "#app/modules/ontology/ontology-resolver/api/schema.js";
import { SearchResponseSchema } from "#app/modules/search/api/schema.js";

import { seedArchive } from "../support/archive.js";
import { useBackend } from "../support/http.js";

const { get, send, submit } = useBackend();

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
        const response = await get("/search?type=concept&q=" + name);
        return SearchResponseSchema.parse(await response.json()).resultList.map(
            (item) => item.id,
        );
    }
    expect(await readGraph()).toEqual([false]);
    await expect.poll(search, { timeout: 10000 }).toEqual([id]);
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
    await expect.poll(search, { timeout: 10000 }).toEqual([]);
});
test.each(["Archive", "Concept"])(
    "pair updates on %s supersede only the former statement of the same key",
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
 RETURN v.name AS value,s.validTo IS NULL AS active ORDER BY value`,
            { targetId, keyId: key.id },
        );
        expect(records.map((record) => record.toObject())).toEqual([
            { value: "Autumn", active: false },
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
