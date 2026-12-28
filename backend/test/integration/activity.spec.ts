import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { SaveProgressSchema } from "#app/modules/activity/activity.schema.js";
import { recordImpressionBatch } from "#app/modules/activity/archive-impression/batch/batch.service.js";
import { listImpression } from "#app/modules/activity/archive-impression/list/list.service.js";
import { listHistory } from "#app/modules/activity/viewing-history/viewing-history.service.js";
import { listProgress } from "#app/modules/activity/viewing-progress/list/list.service.js";
import { saveProgress } from "#app/modules/activity/viewing-progress/save/save.service.js";
import type { Recommendation } from "#app/modules/recommendation/recommendation-random/recommendation-random.schema.js";
import { recommendRandom } from "#app/modules/recommendation/recommendation-random/recommendation-random.service.js";
import { seedArchive, seedPlacement } from "../support/archive.js";

const page = { offset: 0, limit: 10 };
const past = new Date(Date.now() - 60 * 86400000).toISOString();
function createView(archiveId: string) {
    return SaveProgressSchema.parse({
        archiveId,
        sessionId: randomUUID(),
        fileId: randomUUID(),
        positionMs: null,
        pageIndex: null,
        sequence: 1,
        completed: false,
        startedAt: past,
        lastActiveAt: past,
        ended: false,
    });
}
async function recommend(
    mode: Recommendation["mode"] = "RANDOM",
    scope: Recommendation["scope"] = { type: "ALL" },
) {
    const { archiveList } = await recommendRandom({
        scope,
        mode,
        limit: 100,
        days: 30,
    });
    return archiveList.map((item) => item.archive.id).sort();
}

test("concurrent retries, reversed updates and a late close preserve the newest session without touching archive content", async () => {
    const archiveId = await seedArchive("Book");
    await seedPlacement(null, archiveId, "a0");
    const before = await prisma.archive.findUniqueOrThrow({
        where: { id: archiveId },
    });
    const input = createView(archiveId);
    await Promise.all([saveProgress(input), saveProgress(input)]);
    expect((await listProgress(page)).itemList[0]).toMatchObject({
        fileId: input.fileId,
        archiveName: "Book",
    });
    const fileId = randomUUID();
    await saveProgress({ ...input, fileId, pageIndex: 7, sequence: 3 });
    await saveProgress({ ...input, sequence: 2 });
    expect((await listHistory(page)).itemList).toMatchObject([
        { fileId, pageIndex: 7 },
    ]);
    const now = new Date().toISOString();
    await saveProgress({
        ...createView(archiveId),
        startedAt: now,
        lastActiveAt: now,
        positionMs: 4381,
    });
    await saveProgress({ ...input, sequence: 4, ended: true });
    expect((await listProgress(page)).itemList).toMatchObject([
        { positionMs: 4381, pageIndex: null, firstViewedAt: new Date(past) },
    ]);
    expect(
        (await listHistory({ archiveId, offset: 0, limit: 1 })).nextOffset,
    ).toBe(1);
    expect(
        (await listHistory({ archiveId, offset: 1, limit: 1 })).itemList[0]
            .endedAt,
    ).toEqual(new Date(past));
    expect(
        await prisma.archive.findUnique({ where: { id: archiveId } }),
    ).toEqual(before);
    expect(
        SaveProgressSchema.safeParse({ ...input, pageIndex: 2, positionMs: 4 })
            .success,
    ).toBe(false);
});

test("only active placements qualify, including shared children, and restoring reveals the original progress", async () => {
    const parentId = await seedArchive("Collection", "COLLECTION");
    const archiveId = await seedArchive("Shared");
    await seedArchive("Orphan");
    await seedPlacement(null, parentId, "a0");
    await seedPlacement(parentId, archiveId, "a1");
    await seedPlacement(null, archiveId, "a2");
    const conceptId = randomUUID();
    await driver.executeQuery(
        "MATCH (a:Archive {id:$archiveId}) CREATE (a)-[:WITH]->(:Statement)-[:ABOUT_KEY]->(:Concept {id:$conceptId})",
        { archiveId, conceptId },
    );
    const input = createView(archiveId);
    await saveProgress(input);
    expect(await recommend()).toEqual([parentId, archiveId].sort());
    expect(
        await recommend("RANDOM", { type: "COLLECTION", id: parentId }),
    ).toEqual([archiveId]);
    expect(
        await recommend("RANDOM", { type: "CONCEPT", id: conceptId }),
    ).toEqual([archiveId]);
    await driver.executeQuery(
        "MATCH (:Root)-[r:CONTAINS]->(:Archive {id:$archiveId}) SET r.deletedAt=datetime()",
        { archiveId },
    );
    expect((await listProgress(page)).itemList).toHaveLength(1);
    await driver.executeQuery(
        "MATCH (:Archive)-[r:CONTAINS]->(:Archive {id:$archiveId}) SET r.deletedAt=datetime()",
        { archiveId },
    );
    expect((await listProgress(page)).itemList).toEqual([]);
    expect(await recommend()).toEqual([parentId]);
    await driver.executeQuery(
        "MATCH (:Archive)-[r:CONTAINS]->(:Archive {id:$archiveId}) REMOVE r.deletedAt SET r.position='a3'",
        { archiveId },
    );
    expect((await listProgress(page)).itemList[0].fileId).toBe(input.fileId);
    await prisma.archive.delete({ where: { id: archiveId } });
    expect((await listHistory(page)).itemList).toMatchObject([
        { available: false, archiveName: null },
    ]);
    expect((await listProgress(page)).itemList).toEqual([]);
});

test("random reads are passive, impressions deduplicate per context and stale modes compare latest activity", async () => {
    const old = await seedArchive("old"),
        recent = await seedArchive("recent"),
        fresh = await seedArchive("fresh");
    await seedPlacement(null, old, "a0");
    await seedPlacement(null, recent, "a1");
    await seedPlacement(null, fresh, "a2");
    expect(await recommend("NEVER_IMPRESSED")).toEqual(
        [old, recent, fresh].sort(),
    );
    expect((await listImpression(page)).itemList).toEqual([]);
    const event = {
        archiveId: old,
        context: "root",
        sessionId: randomUUID(),
        source: "EXPLORER" as const,
        occurredAt: past,
    };
    const now = new Date().toISOString();
    const batch = {
        eventList: [
            event,
            event,
            { ...event, context: "other" },
            { ...event, archiveId: recent },
            { ...event, archiveId: recent, context: "other", occurredAt: now },
        ],
    };
    expect(await recordImpressionBatch(batch)).toEqual({ count: 4 });
    expect(await recordImpressionBatch(batch)).toEqual({ count: 0 });
    expect(
        (await listImpression({ ...page, archiveId: old, source: "SEARCH" }))
            .itemList,
    ).toEqual([]);
    expect(
        (await listImpression({ ...page, archiveId: recent, limit: 1 }))
            .itemList[0].occurredAt,
    ).toEqual(new Date(now));
    await saveProgress(createView(old));
    await saveProgress({
        ...createView(recent),
        startedAt: now,
        lastActiveAt: now,
    });
    expect(await recommend("NEVER_IMPRESSED")).toEqual([fresh]);
    expect(await recommend("NEVER_VIEWED")).toEqual([fresh]);
    expect(await recommend("STALE_IMPRESSION")).toEqual([old]);
    expect(await recommend("STALE_VIEW")).toEqual([old]);
    expect(await recommend()).toHaveLength(3);
});
