import { HTTPException } from "hono/http-exception";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import {
    getStagingContentState,
    idleTimeoutMs,
    publishItemContent,
    stagingProtection,
    touchStagingSession,
} from "#app/modules/staging/index.js";

import { lockTransfer, transferOwner } from "../upload.service.js";
import type {
    TransferFile,
    TransferIdentity,
} from "./upload-receive.schema.js";

type Transaction = PrismaTypes.TransactionClient;

type ReceiveOperation = "BIND" | "RECEIVE" | "FINISH";

type LockedTransfer = Awaited<ReturnType<typeof lockTransfer>>;

export type EnqueueAnalysis = (
    tx: Transaction,
    sessionId: string,
    itemId: string,
) => Promise<void>;

const REFRESH_INTERVAL_MS = Math.min(idleTimeoutMs / 3, 60_000);

export async function isTransferBound({
    transferId,
    batchItemId,
    tusId,
}: TransferIdentity) {
    const transfer = await prisma.uploadTransfer.findUnique({
        where: {
            id: transferId,
            batchItemId,
            tusId,
        },
        select: { id: true },
    });

    return transfer !== null;
}

function canReceiveTransfer(
    transfer: LockedTransfer,
    tusId: string,
    operation: ReceiveOperation,
): boolean {
    const { status } = transfer;
    const bound = transfer.tusId === tusId;

    switch (operation) {
        case "BIND":
            return (
                (status === "PENDING" && transfer.tusId === null) ||
                (status === "RECEIVING" && bound)
            );

        case "RECEIVE":
            return status === "RECEIVING" && bound;

        case "FINISH":
            return bound && (status === "RECEIVING" || status === "COMPLETED");
    }
}

async function lockReceiveTarget(
    tx: Transaction,
    { transferId, batchItemId, tusId }: TransferIdentity,
    operation: ReceiveOperation,
) {
    const transfer = await lockTransfer(tx, transferId);
    const { sessionId, itemId, status } = transfer;

    if (
        transfer.batchItemId !== batchItemId ||
        transfer.cleanedAt ||
        !canReceiveTransfer(transfer, tusId, operation)
    ) {
        throw new HTTPException(409, {
            message: "傳輸綁定已失效",
        });
    }

    const item = await getStagingContentState(tx, sessionId, itemId);

    const { session } = item;
    const completed = status === "COMPLETED";

    const validContent = completed
        ? item.status === "AVAILABLE" || item.status === "READY"
        : item.status === "PENDING" && item.physicalPath === null;

    if (
        !validContent ||
        item.cleanedAt ||
        item.type !== "FILE" ||
        item.origin !== "UPLOAD" ||
        session.status !== "OPEN" ||
        session.expiresAt <= new Date()
    ) {
        throw new HTTPException(409, {
            message: "傳輸目標已失效",
        });
    }

    const owner = transferOwner(sessionId, transferId);

    if (!completed) {
        try {
            await stagingProtection.requireTargets(tx, owner, [itemId]);
        } catch (error) {
            if (
                error instanceof Error &&
                error.message === "STAGING_PROTECTION_MISSING"
            ) {
                throw new HTTPException(409, {
                    message: "傳輸保護已解除",
                });
            }

            throw error;
        }
    }

    return {
        sessionId,
        itemId,
        owner,
        status,
        lastActivityAt: session.lastActivityAt,
    };
}

export function bindTransfer(identity: TransferIdentity) {
    return prisma.$transaction(async (tx) => {
        const { sessionId, status } = await lockReceiveTarget(
            tx,
            identity,
            "BIND",
        );

        if (status === "RECEIVING") {
            return;
        }

        await touchStagingSession(tx, sessionId);

        await tx.uploadTransfer.update({
            where: {
                id: identity.transferId,
                status: "PENDING",
            },
            data: {
                tusId: identity.tusId,
                status: "RECEIVING",
                startedAt: new Date(),
            },
        });
    });
}

export function authorizeTransfer(
    identity: TransferIdentity,
    hasActivity: boolean,
) {
    return prisma.$transaction(async (tx) => {
        const { sessionId, lastActivityAt } = await lockReceiveTarget(
            tx,
            identity,
            "RECEIVE",
        );

        if (
            hasActivity &&
            Date.now() - lastActivityAt.getTime() >= REFRESH_INTERVAL_MS
        ) {
            await touchStagingSession(tx, sessionId);
        }
    });
}

export async function publishTransfer(
    identity: TransferIdentity,
    { storage, size, offset }: TransferFile,
    enqueueAnalysis: EnqueueAnalysis,
) {
    if (offset !== size) {
        throw new HTTPException(409, {
            message: "傳輸尚未完成",
        });
    }

    await prisma.$transaction(async (tx) => {
        const { sessionId, itemId, status, owner } = await lockReceiveTarget(
            tx,
            identity,
            "FINISH",
        );

        const content = {
            sessionId,
            itemId,
            sourcePath: storage.path,
            size: BigInt(size),
        };

        await publishItemContent(tx, content, identity.tusId);

        if (status === "COMPLETED") {
            return;
        }

        await touchStagingSession(tx, sessionId);

        await tx.uploadTransfer.update({
            where: {
                id: identity.transferId,
                tusId: identity.tusId,
                status: "RECEIVING",
            },
            data: {
                status: "COMPLETED",
                finishedAt: new Date(),
            },
        });

        await stagingProtection.release(tx, owner, itemId);
        await enqueueAnalysis(tx, sessionId, itemId);
    });
}
