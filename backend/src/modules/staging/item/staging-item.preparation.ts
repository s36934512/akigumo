import { isDeepStrictEqual } from "node:util";
import { HTTPException } from "hono/http-exception";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { Prisma, type StagingItem } from "#generated/prisma/client.js";

import { verifyStagingFile } from "../staging.storage.js";
import { lockStagingItems } from "../staging-protection.service.js";

export async function getPreparationSource(
    sessionId: string,
    itemId: string,
    status: "AVAILABLE" | "READY",
) {
    const item = await prisma.stagingItem.findUniqueOrThrow({
        where: {
            id: itemId,
            sessionId,
            type: "FILE",
            status,
            cleanedAt: null,
        },
        select: {
            physicalPath: true,
            name: true,
            size: true,
            origin: true,
        },
    });

    const file = await verifyStagingFile(
        sessionId,
        itemId,
        item.physicalPath,
        item.size,
    );

    return { ...item, ...file };
}

export function getExtractionSource(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    return tx.stagingItem.findFirst({
        where: {
            sessionId,
            status: { not: "REMOVED" },
            cleanedAt: null,
            id: itemId,
        },
        select: {
            id: true,
            type: true,
            status: true,
            extensionCode: true,
        },
    });
}

export function getCandidateItems(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    return tx.stagingItem.findMany({
        where: {
            sessionId,
            status: { not: "REMOVED" },
            cleanedAt: null,
            id: { in: itemIdList },
        },
        select: {
            id: true,
            type: true,
            status: true,
            checksum: true,
            size: true,
        },
        orderBy: { id: "asc" },
    });
}

export interface ItemMetadata {
    checksum: string;
    extensionCode: string | null;
    mimeType: string | null;
    metadata?: Prisma.JsonObject;
}

export function normalizeMetadata(input: ItemMetadata) {
    if (!/^[a-f0-9]{64}$/.test(input.checksum)) {
        throw new HTTPException(409, { message: "無效的檔案校驗值" });
    }

    const metadata =
        input.metadata === undefined
            ? null
            : Object.fromEntries(
                  Object.entries(input.metadata).filter(
                      (entry) => entry[1] !== undefined,
                  ),
              );

    return {
        checksum: input.checksum,
        extensionCode: input.extensionCode,
        mimeType: input.mimeType,
        metadata,
    };
}

type PublishedMetadata = Pick<
    StagingItem,
    "checksum" | "extensionCode" | "mimeType" | "metadata"
>;

export function requireSameMetadata(
    item: PublishedMetadata,
    input: ItemMetadata,
) {
    const { checksum, extensionCode, mimeType, metadata } = item;

    if (
        !isDeepStrictEqual(
            { checksum, extensionCode, mimeType, metadata },
            normalizeMetadata(input),
        )
    ) {
        throw new HTTPException(409, { message: "已發布的檔案資訊不可變更" });
    }
}

export async function publishItemMetadata(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
    input: ItemMetadata,
) {
    await lockStagingItems(tx, sessionId, [itemId]);

    const item = await tx.stagingItem.findFirst({
        where: {
            id: itemId,
            sessionId,
            type: "FILE",
            status: { in: ["AVAILABLE", "READY"] },
            cleanedAt: null,
            session: {
                status: "OPEN",
                expiresAt: { gt: new Date() },
            },
        },
    });

    if (!item) {
        throw new HTTPException(409, { message: "暫存檔案無法發布資訊" });
    }

    await verifyStagingFile(sessionId, itemId, item.physicalPath, item.size);

    if (item.status === "READY") {
        requireSameMetadata(item, input);
        return item;
    }

    const values = normalizeMetadata(input);

    return tx.stagingItem.update({
        where: {
            id: itemId,
            sessionId,
            status: "AVAILABLE",
        },
        data: {
            ...values,
            metadata: values.metadata ?? Prisma.DbNull,
            status: "READY",
        },
    });
}
