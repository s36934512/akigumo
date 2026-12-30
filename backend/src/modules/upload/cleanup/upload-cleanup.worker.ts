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
    const sessionList = await prisma.uploadSession.findMany({
        where: { status: { in: ["CLOSED", "EXPIRED", "CANCELLED"] } },
        select: { id: true },
    });
    for (const { id } of sessionList) {
        if (await isStagingInUse(prisma, id)) continue;
        try {
            await rm(stagingDirectory(id), { recursive: true, force: true });
            await prisma.workflowState.upsert({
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

export function createUploadCleanupWorker(isStagingInUse: IsStagingInUse) {
    const controller = new AbortController();
    let running: Promise<void> | undefined;

    async function processQueue() {
        while (!controller.signal.aborted) {
            try {
                await expireIdleSessions(isStagingInUse);
                await cleanTerminatedSessions(isStagingInUse);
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
