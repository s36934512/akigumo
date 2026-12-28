import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { StatisticsOverviewSchema } from "#app/modules/statistics/statistics-overview/statistics-overview.schema.js";
import { queryStatisticsOverview } from "#app/modules/statistics/statistics-overview/statistics-overview.service.js";
import { seedArchive, seedPlacement } from "../support/archive.js";

test("empty overview has no groups and a decimal zero size", async () => {
    expect(
        StatisticsOverviewSchema.parse(await queryStatisticsOverview()),
    ).toEqual({
        archive: { total: 0, deleted: 0, byType: [] },
        file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
        concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
    });
});
test("groups active records only, keeping null MIME, exact bytes and independent deletion totals", async () => {
    const deletedAt = new Date();
    await prisma.file.createMany({
        data: [
            { mimeType: "image/png", size: 9007199254740993n },
            { mimeType: "image/png", size: 2n },
            { size: null },
            { deletedAt, size: 10n },
        ],
    });
    const sharedId = await seedArchive("A");
    const removedId = await seedArchive("B", "COLLECTION");
    await seedPlacement(null, sharedId, "a0");
    await seedPlacement(removedId, sharedId, "a1", randomUUID());
    await seedPlacement(null, removedId, "a2", randomUUID());
    await prisma.concept.createMany({
        data: [
            { name: "A", verifiedAt: new Date() },
            { name: "B" },
            { name: "C", verifiedAt: new Date(), deletedAt },
        ],
    });
    const overview = await queryStatisticsOverview();
    expect(overview.archive).not.toHaveProperty("byStatus");
    const result = StatisticsOverviewSchema.parse(overview);
    expect(result.archive).toEqual({
        total: 1,
        deleted: 1,
        byType: [{ type: "WORK", count: 1 }],
    });
    expect(result.file).toEqual({
        total: 3,
        deleted: 1,
        totalSize: "9007199254740995",
        byMimeType: expect.arrayContaining([
            { mimeType: "image/png", count: 2, size: "9007199254740995" },
            { mimeType: null, count: 1, size: "0" },
        ]),
    });
    expect(result.file.byMimeType).toHaveLength(2);
    expect(result.concept).toEqual({
        total: 2,
        deleted: 1,
        verified: 1,
        unverified: 1,
    });
});
