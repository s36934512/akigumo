import { prisma } from "#app/infrastructure/database/prisma.js";

export async function queryStatisticsOverview() {
    const [
        archiveTotal,
        archiveDeleted,
        archiveByType,
        archiveByStatus,

        fileTotal,
        fileDeleted,
        fileSize,
        fileByMimeType,

        conceptTotal,
        conceptDeleted,
        conceptVerified,
        conceptUnverified,
    ] = await Promise.all([
        // Archive
        prisma.archive.count({
            where: { deletedAt: null },
        }),
        prisma.archive.count({
            where: { deletedAt: { not: null } },
        }),
        prisma.archive.groupBy({
            by: ["type"],
            where: { deletedAt: null },
            _count: { _all: true },
        }),
        prisma.archive.groupBy({
            by: ["status"],
            where: { deletedAt: null },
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
            total: archiveTotal,
            deleted: archiveDeleted,
            byType: archiveByType.map(({ type, _count }) => ({
                type,
                count: _count._all,
            })),
            byStatus: archiveByStatus.map(({ status, _count }) => ({
                status,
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
