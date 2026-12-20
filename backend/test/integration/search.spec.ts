import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";

import { initializeModules } from "#app/app/initialize-modules.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/logger.js";
import { initializeSearchIndex } from "#app/infrastructure/meilisearch/index.js";
import * as repository from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { createArchive } from "#app/modules/archive/archive-create/core/service.js";
import { deleteConceptList } from "#app/modules/ontology/ontology-delete/core/service.js";
import { createConceptBatch } from "#app/modules/ontology/ontology-registry/core/service.js";
import { handleSearchRoute } from "#app/modules/search/api/handler.js";
import { SearchResponseSchema } from "#app/modules/search/api/schema.js";
import { syncSearchEntity } from "#app/modules/search/worker/search-sync-handler.js";
import { SearchSyncWorker } from "#app/modules/search/worker/search-sync-worker.js";

beforeAll(async () => {
    await initializeSearchIndex();
    await initializeModules();
});
async function syncNextBatch() {
    const list = await repository.claimBatch({ limit: 10 });
    for (const row of list) {
        await syncSearchEntity(row);
        expect(await repository.complete(row)).toBe(true);
    }
    return list;
}
test("both indexes expose current documents, replays converge and soft deletion removes the concept", async () => {
    const name = "Cirrostratus" + randomUUID().replaceAll("-", "");
    const { id } = await createArchive({ name, type: "SERIES" });
    const [conceptId] = await createConceptBatch([{ name }]);
    const list = await syncNextBatch();
    expect(list).toHaveLength(2);
    for (const record of list) await syncSearchEntity(record);
    async function search(type: string) {
        const response = await handleSearchRoute.request(
            "/search?q=" + name + "&type=" + type,
        );
        expect(response.status).toBe(200);
        return SearchResponseSchema.parse(await response.json());
    }
    expect(await search("archive")).toMatchObject({
        resultList: [
            {
                id,
                name,
                type: "SERIES",
                status: "DRAFT",
                entityType: "archive",
            },
        ],
        total: 1,
    });
    expect(await search("concept")).toMatchObject({
        resultList: [{ id: conceptId, name, entityType: "concept" }],
        total: 1,
    });
    expect((await search("all")).resultList).toHaveLength(2);
    await deleteConceptList([conceptId]);
    expect(await syncNextBatch()).toMatchObject([
        { entityId: conceptId, operation: "DELETE" },
    ]);
    await syncSearchEntity(
        list.find((record) => record.entityId === conceptId)!,
    );
    expect(await search("concept")).toMatchObject({ total: 0, resultList: [] });
    await prisma.archive.delete({ where: { id } });
    await syncSearchEntity(list.find((record) => record.entityId === id)!);
    expect(await search("all")).toMatchObject({ total: 0, resultList: [] });
});
test("concurrent claims preserve per-entity FIFO and reject foreign completion", async () => {
    const entityId = randomUUID();
    const data = { entityId, entityType: "CONCEPT" as const };
    await prisma.searchSyncOutbox.createMany({
        data: [
            { ...data, operation: "UPSERT" },
            { ...data, operation: "DELETE" },
        ],
    });
    const claim = () => repository.claimBatch({ limit: 5 });
    const list = (await Promise.all([claim(), claim()])).flat();
    expect(list).toMatchObject([
        { entityId, operation: "UPSERT", attempts: 1 },
    ]);
    const [first] = list;
    const foreign = { id: first.id, processingId: randomUUID() };
    expect(await repository.complete(foreign)).toBe(false);
    expect(await repository.retry(foreign)).toBe("LOST");
    expect(await claim()).toEqual([]);
    expect(await repository.complete(first)).toBe(true);
    expect(await repository.complete(first)).toBe(false);
    expect(await claim()).toMatchObject([{ entityId, operation: "DELETE" }]);
});
test("expired lease changes owner and the fifth failure is terminal", async () => {
    const { id } = await prisma.searchSyncOutbox.create({
        data: {
            entityId: randomUUID(),
            entityType: "ARCHIVE",
            operation: "UPSERT",
            attempts: 3,
        },
    });
    const claim = () => repository.claimBatch({ limit: 1 });
    const [first] = await claim();
    await prisma.searchSyncOutbox.update({
        where: { id },
        data: { processingStartedAt: new Date(0) },
    });
    expect(await repository.recoverStale()).toBe(1);
    expect(await repository.complete(first)).toBe(false);
    const [next] = await claim();
    expect(next.attempts).toBe(5);
    expect(next.processingId).not.toBe(first.processingId);
    expect(await repository.retry(next)).toBe("FAILED");
    expect(await claim()).toEqual([]);
    expect(
        await prisma.searchSyncOutbox.findUnique({ where: { id } }),
    ).toMatchObject({
        status: "FAILED",
        processingId: null,
    });
});
test("transport failure leaves a scheduled retry, never a completed task", async () => {
    const { id } = await prisma.searchSyncOutbox.create({
        data: {
            entityId: randomUUID(),
            entityType: "CONCEPT",
            operation: "UPSERT",
        },
    });
    const worker = new SearchSyncWorker({
        logger,
        async sync() {
            throw new Error("index offline");
        },
    });
    const run = worker.run();
    try {
        await expect
            .poll(() => prisma.searchSyncOutbox.findUnique({ where: { id } }), {
                timeout: 5000,
                interval: 25,
            })
            .toMatchObject({
                status: "PENDING",
                attempts: 1,
                completedAt: null,
                processingId: null,
            });
    } finally {
        await worker.stop();
        await run;
    }
    const row = await prisma.searchSyncOutbox.findUniqueOrThrow({
        where: { id },
    });
    expect(row.scheduledAt.getTime() - row.updatedAt.getTime()).toBe(1000);
});
test("invalid limits and empty searches cannot trigger a query", async () => {
    await expect(repository.claimBatch({ limit: 0 })).rejects.toThrow(
        "positive safe integer",
    );
    for (const query of [
        "q=%20&type=all",
        "q=a&type=other",
        "q=a&type=concept&limit=101",
        "q=a&type=archive&offset=-1",
    ]) {
        expect(
            (await handleSearchRoute.request("/search?" + query)).status,
        ).toBe(400);
    }
});
