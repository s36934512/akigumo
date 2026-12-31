import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import type { TusTransport } from "#app/infrastructure/tus/index.js";
import {
    discardPendingContent,
    getStagingContentState,
    getStagingSessionState,
    stagingProtection,
    verifyDeliveredContent,
} from "#app/modules/staging/index.js";

import {
    transferFile,
    transferIdentity,
} from "./receive/upload-receive.schema.js";
import { endUploadTransfer, lockTransfer } from "./upload.service.js";

async function recoverUploadOwners() {
    for (const owner of await stagingProtection.listOwners("UPLOAD")) {
        try {
            await prisma.$transaction(async (tx) => {
                await stagingProtection.lockOwner(tx, owner);

                const active =
                    z.uuid().safeParse(owner.ownerId).success &&
                    (await tx.uploadTransfer.findFirst({
                        where: {
                            id: owner.ownerId,
                            batchItem: { sessionId: owner.sessionId },
                            status: { in: ["PENDING", "RECEIVING"] },
                        },
                        select: { id: true },
                    }));

                if (!active) {
                    await stagingProtection.releaseOwner(tx, owner);
                }
            });
        } catch (error) {
            logger.warn({ err: error, owner }, "傳輸保護復原失敗");
        }
    }
}

async function recoverReceivingTransfer(
    transport: TusTransport,
    transferId: string,
    batchItemId: string,
    sessionId: string,
    itemId: string,
    tusId: string,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    const item = await getStagingContentState(prisma, sessionId, itemId);

    if (
        item.session.status !== "OPEN" ||
        item.session.expiresAt <= new Date()
    ) {
        signal.throwIfAborted();
        await endUploadTransfer(transferId, "EXPIRED");
        return;
    }

    if (item.status !== "PENDING" || item.cleanedAt) {
        signal.throwIfAborted();
        await endUploadTransfer(transferId, "INVALID_TRANSFER");
        return;
    }

    const upload = await transport.store.inspect(tusId);

    signal.throwIfAborted();

    if (!upload) {
        await endUploadTransfer(transferId, "TRANSFER_LOST");
        return;
    }

    const identity = transferIdentity.safeParse(upload);
    const file = transferFile.safeParse(upload);

    if (
        !identity.success ||
        !file.success ||
        identity.data.tusId !== tusId ||
        identity.data.transferId !== transferId ||
        identity.data.batchItemId !== batchItemId
    ) {
        await endUploadTransfer(transferId, "INVALID_TRANSFER");
        return;
    }

    if (file.data.offset === file.data.size) {
        signal.throwIfAborted();
        await transport.finish(upload);
    }
}

async function cleanupTerminalTransfer(
    transport: TusTransport,
    transferId: string,
    tusId: string,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    await prisma.$transaction(
        async (tx) => {
            const current = await lockTransfer(tx, transferId);
            const { sessionId, itemId, status } = current;

            signal.throwIfAborted();

            if (
                current.tusId !== tusId ||
                status === "PENDING" ||
                status === "RECEIVING"
            ) {
                return;
            }

            if (await stagingProtection.isProtected(tx, sessionId, itemId)) {
                return;
            }

            signal.throwIfAborted();

            if (status === "COMPLETED") {
                await verifyDeliveredContent(tx, sessionId, itemId, tusId);
            } else {
                await discardPendingContent(tx, sessionId, itemId, tusId);
            }

            signal.throwIfAborted();

            await transport.store.discard(tusId);

            signal.throwIfAborted();

            if (!current.cleanedAt) {
                await tx.uploadTransfer.update({
                    where: { id: current.id },
                    data: { cleanedAt: new Date() },
                });
            }
        },
        { timeout: 60_000 },
    );
}

async function reconcileTransfer(
    transport: TusTransport,
    tusId: string,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    const transfer = await prisma.uploadTransfer.findUnique({
        where: { tusId },
        include: { batchItem: true },
    });

    signal.throwIfAborted();

    if (!transfer) {
        await transport.store.discard(tusId);
        return;
    }

    if (transfer.status === "PENDING") {
        await endUploadTransfer(transfer.id, "INVALID_TRANSFER");
    } else if (transfer.status === "RECEIVING") {
        const { sessionId, itemId } = transfer.batchItem;

        await recoverReceivingTransfer(
            transport,
            transfer.id,
            transfer.batchItemId,
            sessionId,
            itemId,
            tusId,
            signal,
        );
    }

    await cleanupTerminalTransfer(transport, transfer.id, tusId, signal);
}

async function recoverUnboundTransfer(transferId: string, sessionId: string) {
    const session = await getStagingSessionState(prisma, sessionId);

    if (session?.status !== "OPEN" || session.expiresAt <= new Date()) {
        await endUploadTransfer(transferId, "EXPIRED");
        return;
    }

    await endUploadTransfer(transferId, "UNBOUND_TIMEOUT");
}

async function cleanupUnboundTransfer(transferId: string) {
    await prisma.$transaction(async (tx) => {
        const current = await lockTransfer(tx, transferId);

        if (
            current.tusId ||
            current.cleanedAt ||
            current.status === "PENDING" ||
            current.status === "RECEIVING"
        ) {
            return;
        }

        if (
            await stagingProtection.isProtected(
                tx,
                current.sessionId,
                current.itemId,
            )
        ) {
            return;
        }

        await tx.uploadTransfer.update({
            where: { id: current.id },
            data: { cleanedAt: new Date() },
        });
    });
}

export async function recoverUploads(transport: TusTransport) {
    await recoverUploadOwners();

    const transferList = await prisma.uploadTransfer.findMany({
        where: { cleanedAt: null },
        select: {
            id: true,
            tusId: true,
            status: true,
            batchItem: {
                select: {
                    sessionId: true,
                },
            },
        },
    });

    const tusIdSet = new Set<string>();

    for (const transfer of transferList) {
        if (transfer.tusId) {
            tusIdSet.add(transfer.tusId);
            continue;
        }

        try {
            if (
                transfer.status === "PENDING" ||
                transfer.status === "RECEIVING"
            ) {
                await recoverUnboundTransfer(
                    transfer.id,
                    transfer.batchItem.sessionId,
                );
            } else {
                await cleanupUnboundTransfer(transfer.id);
            }
        } catch (error) {
            logger.warn(
                { err: error, transferId: transfer.id },
                "未綁定傳輸復原失敗",
            );
        }
    }

    for (const tusId of await transport.store.listIds()) {
        tusIdSet.add(tusId);
    }

    for (const tusId of tusIdSet) {
        try {
            await transport.withLock(tusId, (signal) =>
                reconcileTransfer(transport, tusId, signal),
            );
        } catch (error) {
            logger.warn({ err: error, tusId }, "傳輸復原或清理失敗");
        }
    }
}
