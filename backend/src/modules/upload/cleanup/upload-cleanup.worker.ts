import { rm } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { v5 } from "uuid";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import { TMP_UPLOADS } from "#app/infrastructure/storage/paths.js";

import type { TusTransport } from "#app/infrastructure/tus/tus-server.js";
import { lockUploadSession } from "../session/upload-session.service.js";

type IsStagingInUse = (
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) => Promise<boolean>;

const cleanupType = "UPLOAD_SESSION_CLEANUP";
const pollMs = 60_000;

function cleanupId(sessionId: string) {
    return v5(cleanupType, sessionId);
}

function stagingDirectory(sessionId: string) {
    const root = resolve(TMP_UPLOADS);
    const directory = resolve(root, sessionId);
    if (directory === root || !directory.startsWith(root + sep))
        throw new Error("INVALID_UPLOAD_STAGING_PATH");
    return directory;
}

async function expireIdleSessions(isStagingInUse: IsStagingInUse) {
    const sessionList = await prisma.uploadSession.findMany({
        where: {
            status: "OPEN",
            expiresAt: { lte: new Date() },
        },
        select: { id: true },
    });
    for (const { id } of sessionList) {
        await prisma.$transaction(async (tx) => {
            await lockUploadSession(tx, id);
            if (await isStagingInUse(tx, id)) return;
            await tx.uploadSession.updateMany({
                where: { id, status: "OPEN", expiresAt: { lte: new Date() } },
                data: { status: "EXPIRED", closedAt: new Date() },
            });
        });
    }
}

async function cleanTerminatedSessions(isStagingInUse: IsStagingInUse) {
    const sessionList = await prisma.$queryRaw<{ id: string }[]>`
        SELECT s.id FROM upload_session s
        WHERE s.status IN ('CLOSED', 'EXPIRED', 'CANCELLED')
          AND NOT EXISTS (
              SELECT 1 FROM workflow_state w WHERE w.correlation_id = s.id
              AND w.workflow_type = ${cleanupType} AND w.status = 'SUCCEEDED'
          )`;
    for (const { id } of sessionList) {
        try {
            await prisma.$transaction(async (tx) => {
                await lockUploadSession(tx, id);
                const previous = await tx.workflowState.findUnique({
                    where: { id: cleanupId(id) },
                });
                if (
                    previous?.status === "SUCCEEDED" ||
                    (await isStagingInUse(tx, id))
                )
                    return;
                if (
                    await tx.uploadItem.count({
                        where: { sessionId: id, transferId: { not: null } },
                    })
                )
                    return;
                await rm(stagingDirectory(id), {
                    recursive: true,
                    force: true,
                });
                await tx.workflowState.upsert({
                    where: { id: cleanupId(id) },
                    create: {
                        id: cleanupId(id),
                        correlationId: id,
                        workflowType: cleanupType,
                        status: "SUCCEEDED",
                        data: { cleanedAt: new Date().toISOString() },
                    },
                    update: {
                        status: "SUCCEEDED",
                        lastError: null,
                        data: { cleanedAt: new Date().toISOString() },
                    },
                });
            });
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "STAGING_CLEANUP_FAILED";
            logger.warn({ err: error, sessionId: id }, "暫存清理失敗");
            await prisma.workflowState.upsert({
                where: { id: cleanupId(id) },
                create: {
                    id: cleanupId(id),
                    correlationId: id,
                    workflowType: cleanupType,
                    status: "FAILED",
                    lastError: message,
                    data: { sessionId: id },
                },
                update: { status: "FAILED", lastError: message },
            });
        }
    }
}

async function reconcileTransfer(
    transport: TusTransport,
    transferId: string,
    isStagingInUse: IsStagingInUse,
) {
    const { store } = transport;
    const item = await prisma.uploadItem.findUnique({
        where: { transferId },
        select: {
            id: true,
            sessionId: true,
            status: true,
            session: { select: { status: true, expiresAt: true } },
        },
    });
    if (!item) return store.discard(transferId);
    const { sessionId, id } = item;
    if (item.status === "REMOVED" || item.session.status !== "OPEN") {
        await prisma.$transaction(async (tx) => {
            await lockUploadSession(tx, sessionId);
            if (await isStagingInUse(tx, sessionId)) return;
            await store.discard(transferId);
            if (item.status === "REMOVED") {
                await rm(resolve(stagingDirectory(sessionId), id), {
                    force: true,
                });
            }
            await tx.uploadItem.update({
                where: { id, transferId },
                data: {
                    transferId: null,
                    ...(item.status === "RECEIVING" && { status: "REMOVED" }),
                },
            });
        });
        return;
    }
    if (item.status !== "RECEIVING" || item.session.expiresAt <= new Date())
        return;
    const upload = await store.inspect(transferId);
    if (!upload) {
        await prisma.$transaction(async (tx) => {
            await lockUploadSession(tx, sessionId);
            if (await isStagingInUse(tx, sessionId)) return;
            await store.discard(transferId);
            await tx.uploadItem.updateMany({
                where: { id, transferId, status: "RECEIVING" },
                data: {
                    status: "FAILED",
                    transferId: null,
                    lastError: { code: "TRANSFER_LOST" },
                },
            });
        });
    } else if (upload.offset === upload.size) {
        await transport.finish(upload);
    }
}

async function reconcileTransfers(
    transport: TusTransport,
    isStagingInUse: IsStagingInUse,
) {
    const idSet = await transport.store.listIds();
    const itemList = await prisma.uploadItem.findMany({
        where: { transferId: { not: null } },
        select: {
            transferId: true,
            status: true,
            session: { select: { status: true } },
        },
    });
    for (const item of itemList) {
        if (!item.transferId) continue;
        if (
            item.session.status === "OPEN" &&
            item.status !== "RECEIVING" &&
            item.status !== "REMOVED"
        )
            idSet.delete(item.transferId);
        else idSet.add(item.transferId);
    }
    for (const id of idSet) {
        try {
            await transport.withLock(id, () =>
                reconcileTransfer(transport, id, isStagingInUse),
            );
        } catch (error) {
            logger.warn({ err: error, transferId: id }, "傳輸復原或清理失敗");
        }
    }
}

export async function maintainUploads(
    isStagingInUse: IsStagingInUse,
    transport: TusTransport,
) {
    await expireIdleSessions(isStagingInUse);
    await reconcileTransfers(transport, isStagingInUse);
    await cleanTerminatedSessions(isStagingInUse);
}

export function createUploadCleanupWorker(
    isStagingInUse: IsStagingInUse,
    transport: TusTransport,
) {
    const controller = new AbortController();
    let running: Promise<void> | undefined;

    async function processQueue() {
        while (!controller.signal.aborted) {
            try {
                await maintainUploads(isStagingInUse, transport);
            } catch (error) {
                logger.error({ err: error }, "無法處理上傳暫存清理");
            }
            await delay(pollMs, undefined, {
                signal: controller.signal,
            }).catch(() => undefined);
        }
    }

    return {
        run() {
            running ??= processQueue();
            return running;
        },
        stop() {
            controller.abort();
            return running ?? Promise.resolve();
        },
    };
}
