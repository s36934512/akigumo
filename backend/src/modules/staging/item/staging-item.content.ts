import { HTTPException } from "hono/http-exception";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";

import {
    discardTransferLink,
    ensureStagingLink,
    type ItemContent,
    removeStagingContent,
    stagingItemPath,
    verifyDeliveryLink,
} from "../staging.storage.js";
import {
    lockStagingItems,
    stagingProtection,
} from "../staging-protection.service.js";

export async function requireBatchItems(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    await lockStagingItems(tx, sessionId, itemIdList);

    const count = await tx.stagingItem.count({
        where: {
            sessionId,
            id: { in: itemIdList },
            origin: "UPLOAD",
            cleanedAt: null,
            OR: [
                { type: "DIRECTORY", status: "READY" },
                { type: "FILE", status: "PENDING", physicalPath: null },
            ],
        },
    });

    if (!itemIdList.length || count !== itemIdList.length) {
        throw new HTTPException(409, {
            message: "批次項目重複或不屬於可上傳的暫存資源",
        });
    }
}

export function getStagingContentState(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    return tx.stagingItem.findUniqueOrThrow({
        where: {
            id: itemId,
            sessionId,
        },
        select: {
            type: true,
            origin: true,
            status: true,
            physicalPath: true,
            size: true,
            checksum: true,
            cleanedAt: true,
            session: {
                select: {
                    status: true,
                    expiresAt: true,
                    lastActivityAt: true,
                },
            },
        },
    });
}

export async function publishItemContent(
    tx: PrismaTypes.TransactionClient,
    content: ItemContent,
    sourceFileId: string,
) {
    const { sessionId, itemId, size } = content;

    await lockStagingItems(tx, sessionId, [itemId]);

    const item = await getStagingContentState(tx, sessionId, itemId);

    if (
        item.type !== "FILE" ||
        item.origin !== "UPLOAD" ||
        item.cleanedAt ||
        item.status === "REMOVED" ||
        item.session.status !== "OPEN" ||
        item.session.expiresAt <= new Date()
    ) {
        throw new HTTPException(409, { message: "暫存檔案無法發布" });
    }

    const published = item.status !== "PENDING";

    if (
        published
            ? item.physicalPath !== stagingItemPath(sessionId, itemId) ||
              item.size !== size
            : item.physicalPath !== null
    ) {
        throw new HTTPException(409, { message: "暫存檔案內容衝突" });
    }

    const physicalPath = await ensureStagingLink(
        content,
        { sourceFileId },
        published,
    );

    if (published) {
        return;
    }

    await tx.stagingItem.update({
        where: {
            id: itemId,
            sessionId,
            status: "PENDING",
        },
        data: {
            status: "AVAILABLE",
            physicalPath,
            size,
        },
    });
}

export async function verifyDeliveredContent(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
    sourceFileId: string,
) {
    await lockStagingItems(tx, sessionId, [itemId]);

    const item = await getStagingContentState(tx, sessionId, itemId);

    if (
        item.status === "REMOVED" ||
        item.cleanedAt ||
        item.session.status !== "OPEN"
    ) {
        return;
    }

    if (
        item.status === "PENDING" ||
        item.type !== "FILE" ||
        item.origin !== "UPLOAD"
    ) {
        throw new Error("INVALID_DELIVERY_STATE");
    }

    await verifyDeliveryLink(sessionId, itemId, { sourceFileId }, item);
}

export async function discardPendingContent(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
    sourceFileId: string,
) {
    await lockStagingItems(tx, sessionId, [itemId]);

    const item = await getStagingContentState(tx, sessionId, itemId);

    if (
        item.status === "PENDING" &&
        !item.physicalPath &&
        !(await stagingProtection.isProtected(tx, sessionId, itemId))
    ) {
        await discardTransferLink(sessionId, itemId, sourceFileId);
    }
}

export async function cleanRemovedContent(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    await lockStagingItems(tx, sessionId, [itemId]);

    const item = await getStagingContentState(tx, sessionId, itemId);

    if (item.status !== "REMOVED" || item.cleanedAt) {
        return;
    }

    if (await stagingProtection.isProtected(tx, sessionId, itemId)) {
        return;
    }

    await removeStagingContent(sessionId, itemId);
    await tx.stagingItem.update({
        where: {
            id: itemId,
            sessionId,
            status: "REMOVED",
        },
        data: { cleanedAt: new Date() },
    });
}
