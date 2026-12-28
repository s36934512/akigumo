import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { readCandidates, readCover } from "./archive-cover.cypher.js";

const containerListSchema = z
    .object({
        containerId: z.uuid(),
        name: z.string(),
        fileIdList: z.uuid().array(),
    })
    .array();

async function getImageList(value: unknown) {
    const containerList = containerListSchema.parse(value);
    const idList = containerList.flatMap((item) => item.fileIdList);
    if (!idList.length) return [];
    const fileList = await prisma.file.findMany({
        where: {
            id: { in: idList },
            deletedAt: null,
            mimeType: { startsWith: "image/" },
            physicalPath: { not: null },
        },
        select: { id: true },
    });
    const imageSet = new Set(fileList.map((file) => file.id));
    return containerList.flatMap(({ containerId, name, fileIdList }) => {
        const fileId = fileIdList.find((id) => imageSet.has(id));
        return fileId ? [{ containerId, name, fileId }] : [];
    });
}

export async function getArchiveCoverCandidates(archiveId: string) {
    const result = await driver.executeQuery(readCandidates, { archiveId });
    return getImageList(result.records.map((record) => record.get("item")));
}

export async function getArchiveCover(
    archiveId: string,
    includeCandidates = false,
) {
    const result = await driver.executeQuery(readCover, { archiveId });
    const owner = result.records[0];
    if (!owner)
        throw new HTTPException(404, {
            message: "Archive collection not found",
        });
    const coverList = await getImageList(owner.get("imageList"));
    return {
        coverList,
        custom: coverList.length > 0,
        ...(includeCandidates && {
            candidateList: await getArchiveCoverCandidates(archiveId),
        }),
    };
}
