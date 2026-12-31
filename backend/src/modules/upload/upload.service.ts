import { HTTPException } from "hono/http-exception";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import {
    discardPendingContent,
    getStagingContentState,
    idleTimeoutMs,
    lockStagingItems,
    type ProtectionOwner,
    requireBatchItems,
    stagingProtection,
    touchStagingSession,
} from "#app/modules/staging/index.js";

type Transaction = PrismaTypes.TransactionClient;

export function transferOwner(
    sessionId: string,
    transferId: string,
): ProtectionOwner {
    return { sessionId, ownerType: "UPLOAD", ownerId: transferId };
}

export function createUploadBatch(sessionId: string, itemIdList: string[]) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);
        await requireBatchItems(tx, sessionId, itemIdList);

        const batch = await tx.uploadBatch.create({ data: { sessionId } });
        const itemList = await tx.uploadBatchItem.createManyAndReturn({
            data: itemIdList.map((itemId) => ({
                sessionId,
                batchId: batch.id,
                itemId,
            })),
            select: {
                id: true,
                itemId: true,
            },
        });

        return { id: batch.id, itemList };
    });
}

export function createUploadTransfer(batchItemId: string) {
    return prisma.$transaction(async (tx) => {
        const batchItem = await tx.uploadBatchItem.findUnique({
            where: { id: batchItemId },
        });

        if (!batchItem)
            throw new HTTPException(404, { message: "找不到批次項目" });

        const { sessionId, itemId } = batchItem;

        await touchStagingSession(tx, sessionId);
        await lockStagingItems(tx, sessionId, [itemId]);

        const item = await getStagingContentState(tx, sessionId, itemId);

        if (
            item.type !== "FILE" ||
            item.origin !== "UPLOAD" ||
            item.status !== "PENDING" ||
            item.physicalPath !== null ||
            item.cleanedAt
        )
            throw new HTTPException(409, { message: "僅可傳輸尚未交付的檔案" });

        // Different batches can reference the same locked staging item.
        const active = await tx.uploadTransfer.findFirst({
            where: {
                batchItem: {
                    sessionId,
                    itemId,
                },
                status: {
                    in: ["PENDING", "RECEIVING"],
                },
            },
            select: {
                id: true,
            },
        });

        if (active)
            throw new HTTPException(409, { message: "此檔案已有進行中的傳輸" });

        const transfer = await tx.uploadTransfer.create({
            data: {
                batchItemId,
            },
            select: {
                id: true,
            },
        });

        await stagingProtection.acquire(
            tx,
            transferOwner(sessionId, transfer.id),
            itemId,
        );

        return transfer;
    });
}

export async function lockTransfer(tx: Transaction, transferId: string) {
    const address = await tx.uploadTransfer.findUnique({
        where: {
            id: transferId,
        },
        select: {
            batchItem: {
                select: {
                    sessionId: true,
                    itemId: true,
                },
            },
        },
    });

    if (!address) throw new HTTPException(404, { message: "找不到傳輸紀錄" });

    const { sessionId, itemId } = address.batchItem;

    await lockStagingItems(tx, sessionId, [itemId]);
    await tx.$queryRaw`
        SELECT id FROM upload_transfer
        WHERE id = ${transferId}::uuid
        FOR UPDATE
    `;

    const transfer = await tx.uploadTransfer.findUniqueOrThrow({
        where: {
            id: transferId,
        },
    });

    return { ...transfer, sessionId, itemId };
}

export function endUploadTransfer(
    transferId: string,
    reason:
        | "CANCELLED"
        | "EXPIRED"
        | "TRANSFER_LOST"
        | "INVALID_TRANSFER"
        | "UNBOUND_TIMEOUT",
) {
    return prisma.$transaction(async (tx) => {
        const { id, sessionId, itemId, tusId, status, createdAt } =
            await lockTransfer(tx, transferId);

        if (status === "CANCELLED" || status === "FAILED") return;
        if (status === "COMPLETED") {
            if (reason === "CANCELLED")
                throw new HTTPException(409, { message: "傳輸已完成" });

            return;
        }

        if (
            reason === "UNBOUND_TIMEOUT" &&
            (tusId !== null || Date.now() - createdAt.getTime() < idleTimeoutMs)
        )
            return;

        if (reason === "EXPIRED") {
            const { session } = await getStagingContentState(
                tx,
                sessionId,
                itemId,
            );

            if (session.status === "OPEN" && session.expiresAt > new Date())
                return;
        }

        const finishedAt = new Date();
        await tx.uploadTransfer.update({
            where: {
                id,
            },
            data: {
                status:
                    reason === "CANCELLED" || reason === "EXPIRED"
                        ? "CANCELLED"
                        : "FAILED",
                lastError:
                    reason === "CANCELLED" ? undefined : { code: reason },
                finishedAt,
                cleanedAt: tusId ? null : finishedAt,
            },
        });

        await stagingProtection.releaseOwner(tx, transferOwner(sessionId, id));

        if (tusId) await discardPendingContent(tx, sessionId, itemId, tusId);
    });
}
