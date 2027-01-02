import { HTTPException } from "hono/http-exception";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { uniqueArray } from "#app/utils/array.js";

import { readCandidates, readCover } from "./archive-cover.cypher.js";
import {
    type ArchiveCoverImage,
    ArchiveCoverImageSchema,
} from "./archive-cover.schema.js";

const imageListSchema = ArchiveCoverImageSchema.array();

async function getImageSet(imageList: ArchiveCoverImage[]) {
    const fileIdList = uniqueArray(imageList.map(({ fileId }) => fileId));

    if (!fileIdList.length) {
        return new Set<string>();
    }

    const fileList = await prisma.file.findMany({
        where: {
            id: { in: fileIdList },
            deletedAt: null,
            storageStatus: "AVAILABLE",
            mimeType: { startsWith: "image/" },
        },
        select: { id: true },
    });

    return new Set(fileList.map(({ id }) => id));
}

export async function getArchiveCoverCandidates(archiveId: string) {
    const { candidateList = [] } = await getArchiveCover(archiveId, true);

    return candidateList;
}

export async function getArchiveCover(
    archiveId: string,
    includeCandidates = false,
) {
    const session = driver.session({
        database: "neo4j",
    });

    const result = await (async () => {
        try {
            return await session.executeRead(async (tx) => {
                const { records } = await tx.run(readCover, {
                    archiveId,
                });

                const owner = records[0];

                if (!owner) {
                    throw new HTTPException(404, {
                        message: "ARCHIVE_NOT_FOUND",
                    });
                }

                const coverList = imageListSchema.parse(owner.get("coverList"));

                if (!includeCandidates) {
                    return { coverList };
                }

                const candidateResult = await tx.run(readCandidates, {
                    archiveId,
                });

                const candidateList = imageListSchema.parse(
                    candidateResult.records.map((record) => record.get("item")),
                );

                return {
                    coverList,
                    candidateList,
                };
            });
        } finally {
            await session.close();
        }
    })();

    const imageSet = await getImageSet([
        ...result.coverList,
        ...(result.candidateList ?? []),
    ]);

    return {
        coverList: result.coverList.filter(({ fileId }) =>
            imageSet.has(fileId),
        ),
        ...(result.candidateList !== undefined && {
            candidateList: result.candidateList.filter(({ fileId }) =>
                imageSet.has(fileId),
            ),
        }),
    };
}
