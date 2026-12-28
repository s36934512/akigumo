import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { isArchiveParent } from "#app/modules/graph/cypher/archive.js";

export async function queryStatisticsOverview() {
    const { records } = await driver.executeQuery(
        `
        MATCH (parent)-[r:CONTAINS]->(a:Archive)
        WHERE ${isArchiveParent("parent")}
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

        fileDeleted,
        fileByMimeType,

        conceptDeleted,
        conceptVerified,
        conceptUnverified,
    ] = await Promise.all([
        // Archive
        prisma.archive.count({
            where: { id: { in: deletedIdList } },
        }),
        prisma.archive.groupBy({
            by: ["type"],
            where: { id: { notIn: deletedIdList } },
            _count: { _all: true },
        }),

        // File
        prisma.file.count({
            where: { deletedAt: { not: null } },
        }),
        prisma.file.groupBy({
            by: ["mimeType"],
            where: { deletedAt: null },
            _count: { _all: true },
            _sum: { size: true },
        }),

        // Concept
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
            total: fileByMimeType.reduce(
                (total, group) => total + group._count._all,
                0,
            ),
            deleted: fileDeleted,
            totalSize: fileByMimeType
                .reduce((total, group) => total + (group._sum.size ?? 0n), 0n)
                .toString(),
            byMimeType: fileByMimeType.map(({ mimeType, _count, _sum }) => ({
                mimeType,
                count: _count._all,
                size: (_sum.size ?? 0n).toString(),
            })),
        },

        concept: {
            total: conceptVerified + conceptUnverified,
            deleted: conceptDeleted,
            verified: conceptVerified,
            unverified: conceptUnverified,
        },
    };
}
