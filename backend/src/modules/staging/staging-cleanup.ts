import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";

import { cleanRemovedContent } from "./item/staging-item.content.js";
import {
    listStagingFiles,
    listStagingStorageSessions,
    removeExtractionContent,
    removeStagingContent,
    sweepExtractionWorkspaces,
} from "./staging.storage.js";
import {
    lockStagingItems,
    lockStagingSession,
    stagingProtection,
} from "./staging-protection.service.js";

type Transaction = PrismaTypes.TransactionClient;

async function expireSession(tx: Transaction, sessionId: string) {
    await lockStagingSession(tx, sessionId);

    const session = await tx.stagingSession.findUnique({
        where: { id: sessionId },
    });

    if (session?.status !== "OPEN" || session.expiresAt > new Date()) {
        return;
    }

    await tx.$queryRaw`
        SELECT id FROM staging_item 
        WHERE session_id = ${sessionId}::uuid 
        ORDER BY id 
        FOR UPDATE
    `;

    if (await stagingProtection.isProtected(tx, sessionId)) {
        return;
    }

    await tx.stagingSession.update({
        where: { id: sessionId },
        data: {
            status: "EXPIRED",
            closedAt: new Date(),
        },
    });
}

async function cleanTerminatedSession(tx: Transaction, sessionId: string) {
    await lockStagingSession(tx, sessionId);

    const session = await tx.stagingSession.findFirst({
        where: {
            id: sessionId,
            status: { not: "OPEN" },
            cleanedAt: null,
        },
    });

    if (!session) {
        return;
    }

    await tx.$queryRaw`
        SELECT id FROM staging_item
        WHERE session_id = ${sessionId}::uuid 
        ORDER BY id 
        FOR UPDATE
    `;

    if (await stagingProtection.isProtected(tx, sessionId)) {
        return;
    }

    await removeStagingContent(sessionId);

    const cleanedAt = new Date();

    await tx.stagingItem.updateMany({
        where: {
            sessionId,
            cleanedAt: null,
        },
        data: { cleanedAt },
    });

    await tx.stagingDerivation.updateMany({
        where: {
            sessionId,
            invalidatedAt: null,
        },
        data: { invalidatedAt: session.closedAt ?? cleanedAt },
    });

    await tx.stagingDerivation.updateMany({
        where: {
            sessionId,
            cleanedAt: null,
        },
        data: { cleanedAt },
    });

    await tx.stagingSession.update({
        where: { id: sessionId },
        data: { cleanedAt },
    });
}

async function cleanInvalidatedBatch(
    tx: Transaction,
    sessionId: string,
    id: string,
) {
    await lockStagingSession(tx, sessionId);

    const batch = await tx.stagingDerivation.findFirst({
        where: {
            sessionId,
            id,
            invalidatedAt: { not: null },
            cleanedAt: null,
        },
        select: {
            sourceItemId: true,
            items: {
                select: {
                    id: true,
                    cleanedAt: true,
                },
            },
        },
    });

    if (!batch || batch.items.some((item) => !item.cleanedAt)) {
        return;
    }

    const targetList = [
        batch.sourceItemId,
        ...batch.items.map((item) => item.id),
    ];

    await lockStagingItems(tx, sessionId, targetList);

    if (
        await tx.stagingProtection.findFirst({
            where: {
                sessionId,
                releasedAt: null,
                OR: [{ itemId: null }, { itemId: { in: targetList } }],
            },
            select: { id: true },
        })
    ) {
        return;
    }

    await removeExtractionContent(sessionId, id);
    await tx.stagingDerivation.update({
        where: { id },
        data: { cleanedAt: new Date() },
    });
}

// Publication and protection acquisition both hold the session lock. Only an
// unprotected session can have its uncommitted links and workspaces swept.
async function reconcileStorage(tx: Transaction, sessionId: string) {
    await lockStagingSession(tx, sessionId);

    const session = await tx.stagingSession.findUnique({
        where: { id: sessionId },
    });

    if (await stagingProtection.isProtected(tx, sessionId)) {
        return;
    }

    if (!session || session.cleanedAt) {
        await removeStagingContent(sessionId);
        return;
    }

    if (session.status !== "OPEN") {
        return;
    }

    await sweepExtractionWorkspaces(tx, sessionId);

    const fileList = await listStagingFiles(sessionId);
    const itemList = await tx.stagingItem.findMany({
        where: {
            sessionId,
            type: "FILE",
            cleanedAt: null,
            status: { in: ["AVAILABLE", "READY"] },
        },
        select: { id: true },
    });

    const savedSet = new Set(itemList.map((item) => item.id));
    const orphanList = fileList.filter((id) => !savedSet.delete(id));

    await lockStagingItems(tx, sessionId, orphanList);

    for (const id of orphanList) {
        await removeStagingContent(sessionId, id);
    }

    if (savedSet.size) {
        logger.warn(
            { sessionId, itemIdList: [...savedSet] },
            "已發布的暫存檔案遺失",
        );
    }
}

async function cleanResource(
    sessionId: string,
    run: (tx: Transaction) => Promise<void>,
) {
    try {
        await prisma.$transaction(run, { timeout: 60_000 });
    } catch (error) {
        logger.warn({ err: error, sessionId }, "暫存清理失敗，將於下次重試");
    }
}

export async function cleanStagingResources() {
    const expiredList = await prisma.stagingSession.findMany({
        where: {
            status: "OPEN",
            expiresAt: { lte: new Date() },
        },
        select: { id: true },
    });

    for (const { id } of expiredList) {
        await cleanResource(id, (tx) => expireSession(tx, id));
    }

    const terminatedList = await prisma.stagingSession.findMany({
        where: {
            status: { not: "OPEN" },
            cleanedAt: null,
        },
        select: { id: true },
    });

    for (const { id } of terminatedList) {
        await cleanResource(id, (tx) => cleanTerminatedSession(tx, id));
    }

    const removedList = await prisma.stagingItem.findMany({
        where: {
            status: "REMOVED",
            cleanedAt: null,
            session: { status: "OPEN" },
        },
        select: {
            id: true,
            sessionId: true,
        },
    });

    for (const { id, sessionId } of removedList) {
        await cleanResource(sessionId, (tx) =>
            cleanRemovedContent(tx, sessionId, id),
        );
    }

    const invalidList = await prisma.stagingDerivation.findMany({
        where: {
            invalidatedAt: { not: null },
            cleanedAt: null,
        },
        select: {
            id: true,
            sessionId: true,
        },
    });

    for (const { id, sessionId } of invalidList) {
        await cleanResource(sessionId, (tx) =>
            cleanInvalidatedBatch(tx, sessionId, id),
        );
    }

    const sessionSet = await listStagingStorageSessions();
    const publishedList = await prisma.stagingSession.findMany({
        where: {
            status: "OPEN",
            items: {
                some: {
                    type: "FILE",
                    status: { in: ["AVAILABLE", "READY"] },
                    cleanedAt: null,
                },
            },
        },
        select: { id: true },
    });

    for (const { id } of publishedList) {
        sessionSet.add(id);
    }
    for (const sessionId of sessionSet) {
        await cleanResource(sessionId, (tx) => reconcileStorage(tx, sessionId));
    }
}
