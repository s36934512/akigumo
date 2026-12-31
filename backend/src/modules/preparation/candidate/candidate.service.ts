import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import {
    getCandidateItems,
    touchStagingSession,
} from "#app/modules/staging/index.js";
import type { FileStorageStatus } from "#generated/prisma/enums.js";

const candidateTypeMap = {
    AVAILABLE: "REUSE",
    MISSING: "RESTORE",
    PURGED: "RESTORE",
} satisfies Record<FileStorageStatus, "REUSE" | "RESTORE">;

function getContentKey(checksum: string, size: bigint) {
    return `${checksum}:${size}`;
}

export function listFileCandidates(
    sessionId: string,
    stagingItemIdList: string[],
) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const itemIdSet = new Set(
            stagingItemIdList.map((id) => id.toLowerCase()),
        );
        const itemList = await getCandidateItems(tx, sessionId, [...itemIdSet]);

        if (itemList.length !== itemIdSet.size) {
            throw new HTTPException(404, { message: "找不到上傳項目" });
        }

        const itemIdListMap = new Map<string, string[]>();
        const matchList: { checksum: string; size: bigint }[] = [];

        for (const { id, type, status, checksum, size } of itemList) {
            if (
                type !== "FILE" ||
                status !== "READY" ||
                !checksum ||
                !/^[a-f0-9]{64}$/.test(checksum) ||
                size === null
            ) {
                throw new HTTPException(409, {
                    message: "僅能查詢已完成分析的檔案",
                });
            }

            const key = getContentKey(checksum, size);
            const itemIdList = itemIdListMap.get(key);

            if (itemIdList) {
                itemIdList.push(id);
            } else {
                itemIdListMap.set(key, [id]);
                matchList.push({ checksum, size });
            }
        }

        const fileList = await tx.file.findMany({
            where: { OR: matchList },
            select: {
                id: true,
                checksum: true,
                size: true,
                extensionCode: true,
                mimeType: true,
                storageStatus: true,
                createdAt: true,
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });

        return fileList.flatMap((file) => {
            const itemIdList =
                itemIdListMap.get(getContentKey(file.checksum, file.size)) ??
                [];

            return itemIdList.map((stagingItemId) => ({
                stagingItemId,
                fileId: file.id,
                checksum: file.checksum,
                size: file.size.toString(),
                extensionCode: file.extensionCode,
                mimeType: file.mimeType,
                storageStatus: file.storageStatus,
                createdAt: file.createdAt.toISOString(),
                candidateType: candidateTypeMap[file.storageStatus],
            }));
        });
    });
}
