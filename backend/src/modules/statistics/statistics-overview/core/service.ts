import { z } from "zod";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

export async function queryStatisticsOverview() {
    // A removed placement does not delete an archive shared by another parent.
    const { records } = await driver.executeQuery(
        `
        MATCH (parent)-[r:CONTAINS]->(a:Archive)
        WHERE parent:Archive OR (parent:Root AND parent.singletonKey = 'ROOT')
        WITH a, count(r.deletedAt) AS removed, count(r) AS total
        WHERE removed = total
        RETURN a.id AS id
    `,
        {},
        { database: "neo4j" },
    );
    const deletedIdList = records.map((record) =>
        z.uuid().parse(record.get("id")),
    );
    const [
        archiveDeleted,
        archiveByType,
        fileTotal,
        fileDeleted,
        fileSize,
        fileByMimeType,

        conceptTotal,
        conceptDeleted,
        conceptVerified,
        conceptUnverified,
    ] = await Promise.all([
        prisma.archive.count({ where: { id: { in: deletedIdList } } }),
        prisma.archive.groupBy({
            by: ["type"],
            where: { id: { notIn: deletedIdList } },
            _count: { _all: true },
        }),

        // File
        prisma.file.count({
            where: { deletedAt: null },
        }),
        prisma.file.count({
            where: { deletedAt: { not: null } },
        }),
        prisma.file.aggregate({
            where: { deletedAt: null },
            _sum: { size: true },
        }),
        prisma.file.groupBy({
            by: ["mimeType"],
            where: { deletedAt: null },
            _count: { _all: true },
            _sum: { size: true },
        }),

        // Concept
        prisma.concept.count({
            where: { deletedAt: null },
        }),
        prisma.concept.count({
            where: { deletedAt: { not: null } },
        }),
        prisma.concept.count({
            where: {
                deletedAt: null,
                verifiedAt: { not: null },
            },
        }),
        prisma.concept.count({
            where: {
                deletedAt: null,
                verifiedAt: null,
            },
        }),
    ]);

    return {
        archive: {
            total: archiveByType.reduce(
                (total, group) => total + group._count._all,
                0,
            ),
            deleted: archiveDeleted,
            byType: archiveByType.map(({ type, _count }) => ({
                type,
                count: _count._all,
            })),
        },

        file: {
            total: fileTotal,
            deleted: fileDeleted,
            totalSize: (fileSize._sum.size ?? 0n).toString(),
            byMimeType: fileByMimeType.map(({ mimeType, _count, _sum }) => ({
                mimeType,
                count: _count._all,
                size: (_sum.size ?? 0n).toString(),
            })),
        },

        concept: {
            total: conceptTotal,
            deleted: conceptDeleted,
            verified: conceptVerified,
            unverified: conceptUnverified,
        },
    };
}
