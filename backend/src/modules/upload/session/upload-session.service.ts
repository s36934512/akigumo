import { HTTPException } from "hono/http-exception";

import { env } from "#app/config/env.js";
import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";

export const idleTimeoutMs = env.storage.uploadIdleMinutes * 60_000;

function getActivityWindow() {
    const lastActivityAt = new Date();

    return {
        lastActivityAt,
        expiresAt: new Date(lastActivityAt.getTime() + idleTimeoutMs),
    };
}

export function createUploadSession() {
    return prisma.uploadSession.create({
        data: getActivityWindow(),
    });
}

export async function touchUploadSession(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    const activity = getActivityWindow();

    const [session] = await tx.uploadSession.updateManyAndReturn({
        where: {
            id: sessionId,
            status: "OPEN",
            expiresAt: {
                gt: activity.lastActivityAt,
            },
        },
        data: activity,
    });

    if (session) return session;

    const existing = await tx.uploadSession.findUnique({
        where: {
            id: sessionId,
        },
        select: {
            id: true,
        },
    });

    if (!existing)
        throw new HTTPException(404, {
            message: "找不到上傳工作階段",
        });

    throw new HTTPException(409, {
        message: "上傳工作階段已關閉或過期",
    });
}

export function getUploadSession(sessionId: string) {
    return prisma.$transaction((tx) => touchUploadSession(tx, sessionId));
}

export async function listUploadSessions(
    page: number,
    pageSize: number,
    status?: "OPEN" | "CLOSED" | "EXPIRED" | "CANCELLED",
) {
    const where = status ? { status } : {};
    const [total, itemList] = await prisma.$transaction([
        prisma.uploadSession.count({ where }),
        prisma.uploadSession.findMany({
            where,
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * pageSize,
            take: pageSize,
        }),
    ]);

    return { page, pageSize, total, itemList };
}

export async function getUploadSessionDetail<T>(
    sessionId: string,
    getSummary: (sessionId: string) => Promise<T>,
) {
    const session = await prisma.uploadSession.findUnique({
        where: {
            id: sessionId,
        },
    });

    if (!session)
        throw new HTTPException(404, { message: "找不到上傳工作階段" });

    const [uploadItemCount, summary] = await Promise.all([
        prisma.uploadItem.count({
            where: {
                sessionId,
            },
        }),
        getSummary(sessionId),
    ]);

    return {
        ...session,
        uploadItemCount,
        ...summary,
    };
}

export type HasActiveExecution = (
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) => Promise<boolean>;

export async function closeUploadSession(
    sessionId: string,
    hasActiveExecution: HasActiveExecution,
) {
    return prisma.$transaction(async (tx) => {
        await lockUploadSession(tx, sessionId);

        const session = await getUploadSessionState(tx, sessionId);

        if (!session)
            throw new HTTPException(404, { message: "找不到上傳工作階段" });
        if (session.status !== "OPEN")
            throw new HTTPException(409, { message: "上傳工作階段已結束" });

        const active = await hasActiveExecution(tx, sessionId);

        if (active)
            throw new HTTPException(409, {
                message: "工作階段仍有執行中的匯入",
            });

        return tx.uploadSession.update({
            where: {
                id: sessionId,
            },
            data: {
                status: "CLOSED",
                closedAt: new Date(),
            },
        });
    });
}

export async function cancelUploadSession(
    sessionId: string,
    hasActiveExecution: HasActiveExecution,
) {
    return prisma.$transaction(async (tx) => {
        await lockUploadSession(tx, sessionId);

        const session = await getUploadSessionState(tx, sessionId);

        if (!session)
            throw new HTTPException(404, { message: "找不到上傳工作階段" });
        if (session.status !== "OPEN")
            throw new HTTPException(409, { message: "上傳工作階段已結束" });

        const execution = await hasActiveExecution(tx, sessionId);

        if (execution)
            throw new HTTPException(409, { message: "請先取消執行中的匯入" });

        return tx.uploadSession.update({
            where: {
                id: sessionId,
            },
            data: {
                status: "CANCELLED",
                closedAt: new Date(),
            },
        });
    });
}

export function lockUploadSession(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    return tx.$queryRaw`
        SELECT id FROM upload_session
        WHERE id = ${sessionId}::uuid
        FOR UPDATE
    `;
}

export function getUploadSessionState(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    return tx.uploadSession.findUnique({
        where: {
            id: sessionId,
        },
        select: {
            status: true,
            expiresAt: true,
        },
    });
}
