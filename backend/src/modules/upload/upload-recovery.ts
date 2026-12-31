import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";

import type { TusTransport } from "#app/infrastructure/tus/tus-server.js";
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
                            batchItem: {
                                sessionId: owner.sessionId,
                            },
                            status: {
                                in: ["PENDING", "RECEIVING"],
                            },
                        },
                        select: {
                            id: true,
                        },
                    }));

                if (!active) await stagingProtection.releaseOwner(tx, owner);
            });
        } catch (error) {
            logger.warn({ err: error, owner }, "傳輸保護復原失敗");
        }
    }
}

async function reconcileTransfer(transport: TusTransport, tusId: string) {
    const { store } = transport;
    const transfer = await prisma.uploadTransfer.findUnique({
        where: {
            tusId,
        },
        include: {
            batchItem: true,
        },
    });

    if (!transfer) return store.discard(tusId);

    const { sessionId, itemId } = transfer.batchItem;

    const item = await getStagingContentState(prisma, sessionId, itemId);

    if (transfer.status === "PENDING") {
        await endUploadTransfer(transfer.id, "INVALID_TRANSFER");
    } else if (transfer.status === "RECEIVING") {
        if (
            item.session.status !== "OPEN" ||
            item.session.expiresAt <= new Date()
        ) {
            await endUploadTransfer(transfer.id, "EXPIRED");
        } else if (item.status !== "PENDING" || item.cleanedAt) {
            await endUploadTransfer(transfer.id, "INVALID_TRANSFER");
        } else {
            const upload = await store.inspect(tusId);

            if (!upload) {
                await endUploadTransfer(transfer.id, "TRANSFER_LOST");
            } else {
                const identity = transferIdentity.safeParse(upload);
                const file = transferFile.safeParse(upload);

                if (
                    !identity.success ||
                    !file.success ||
                    identity.data.tusId !== tusId ||
                    identity.data.transferId !== transfer.id ||
                    identity.data.batchItemId !== transfer.batchItemId
                ) {
                    await endUploadTransfer(transfer.id, "INVALID_TRANSFER");
                } else {
                    if (file.data.offset === file.data.size)
                        await transport.finish(upload);

                    return;
                }
            }
        }
    }

    await prisma.$transaction(
        async (tx) => {
            const current = await lockTransfer(tx, transfer.id);

            if (
                current.tusId !== tusId ||
                current.status === "PENDING" ||
                current.status === "RECEIVING"
            )
                return;
            if (await stagingProtection.isProtected(tx, sessionId, itemId))
                return;

            if (current.status === "COMPLETED")
                await verifyDeliveredContent(tx, sessionId, itemId, tusId);
            else await discardPendingContent(tx, sessionId, itemId, tusId);

            await store.discard(tusId);

            if (!current.cleanedAt)
                await tx.uploadTransfer.update({
                    where: {
                        id: current.id,
                    },
                    data: {
                        cleanedAt: new Date(),
                    },
                });
        },
        { timeout: 60_000 },
    );
}

async function recoverUnboundTransfer(id: string, sessionId: string) {
    const session = await getStagingSessionState(prisma, sessionId);

    if (session?.status !== "OPEN" || session.expiresAt <= new Date())
        await endUploadTransfer(id, "EXPIRED");
    else await endUploadTransfer(id, "UNBOUND_TIMEOUT");
}

export async function recoverUploads(transport: TusTransport) {
    await recoverUploadOwners();

    const transferList = await prisma.uploadTransfer.findMany({
        where: {
            cleanedAt: null,
        },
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

    const idSet = new Set<string>();

    for (const transfer of transferList) {
        if (transfer.tusId) {
            idSet.add(transfer.tusId);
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
                await prisma.$transaction(async (tx) => {
                    const current = await lockTransfer(tx, transfer.id);
                    if (
                        current.tusId ||
                        current.cleanedAt ||
                        (await stagingProtection.isProtected(
                            tx,
                            current.sessionId,
                            current.itemId,
                        ))
                    )
                        return;

                    await tx.uploadTransfer.update({
                        where: {
                            id: current.id,
                        },
                        data: {
                            cleanedAt: new Date(),
                        },
                    });
                });
            }
        } catch (error) {
            logger.warn(
                { err: error, transferId: transfer.id },
                "未綁定傳輸復原失敗",
            );
        }
    }

    for (const id of await transport.store.listIds()) idSet.add(id);
    for (const tusId of idSet) {
        try {
            await transport.withLock(tusId, () =>
                reconcileTransfer(transport, tusId),
            );
        } catch (error) {
            logger.warn({ err: error, tusId }, "傳輸復原或清理失敗");
        }
    }
}
