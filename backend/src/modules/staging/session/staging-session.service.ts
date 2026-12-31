import { HTTPException } from "hono/http-exception";

import { env } from "#app/config/env.js";
import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import type { StagingSessionStatus } from "#generated/prisma/client.js";

import {
    lockStagingSession,
    stagingProtection,
} from "../staging-protection.service.js";
import type { SessionSummary } from "./staging-session.schema.js";

export const idleTimeoutMs = env.storage.stagingIdleMinutes * 60_000;

function getActivityWindow() {
    const lastActivityAt = new Date();

    return {
        lastActivityAt,
        expiresAt: new Date(lastActivityAt.getTime() + idleTimeoutMs),
    };
}

export function createStagingSession() {
    return prisma.stagingSession.create({
        data: getActivityWindow(),
    });
}

export async function touchStagingSession(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    const activity = getActivityWindow();

    const [session] = await tx.stagingSession.updateManyAndReturn({
        where: {
            id: sessionId,
            status: "OPEN",
            expiresAt: { gt: activity.lastActivityAt },
        },
        data: activity,
    });

    if (session) {
        return session;
    }

    const existing = await tx.stagingSession.findUnique({
        where: { id: sessionId },
        select: { id: true },
    });

    if (!existing) {
        throw new HTTPException(404, {
            message: "找不到暫存工作階段",
        });
    }

    throw new HTTPException(409, {
        message: "暫存工作階段已關閉或過期",
    });
}

export function getStagingSession(sessionId: string) {
    return prisma.$transaction((tx) => touchStagingSession(tx, sessionId));
}

export async function listStagingSessions(
    page: number,
    pageSize: number,
    status?: StagingSessionStatus,
) {
    const where = status ? { status } : {};
    const [total, itemList] = await prisma.$transaction([
        prisma.stagingSession.count({ where }),
        prisma.stagingSession.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * pageSize,
            take: pageSize,
        }),
    ]);

    return { page, pageSize, total, itemList };
}

export async function getStagingSessionDetail(
    sessionId: string,
    getSummary: (sessionId: string) => Promise<SessionSummary>,
) {
    const session = await prisma.stagingSession.findUnique({
        where: { id: sessionId },
    });

    if (!session) {
        throw new HTTPException(404, { message: "找不到暫存工作階段" });
    }

    const [summary, resourceProtected, itemCount] = await Promise.all([
        getSummary(sessionId),
        stagingProtection.isProtected(prisma, sessionId),
        prisma.stagingItem.count({
            where: {
                sessionId,
                status: { not: "REMOVED" },
            },
        }),
    ]);

    return {
        ...session,
        ...summary,
        resourceProtected,
        itemCount,
    };
}

export function endStagingSession(
    sessionId: string,
    status: "CLOSED" | "CANCELLED",
) {
    return prisma.$transaction(async (tx) => {
        await lockStagingSession(tx, sessionId);

        const session = await getStagingSessionState(tx, sessionId);

        if (!session) {
            throw new HTTPException(404, { message: "找不到暫存工作階段" });
        }

        if (session.status !== "OPEN" || session.expiresAt <= new Date()) {
            throw new HTTPException(409, {
                message: "暫存工作階段已結束或過期",
            });
        }

        if (await stagingProtection.isProtected(tx, sessionId)) {
            throw new HTTPException(409, {
                message: "工作階段仍有受保護的暫存資源",
            });
        }

        return tx.stagingSession.update({
            where: { id: sessionId },
            data: {
                status,
                closedAt: new Date(),
            },
        });
    });
}

export function getStagingSessionState(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    return tx.stagingSession.findUnique({
        where: { id: sessionId },
        select: {
            status: true,
            expiresAt: true,
        },
    });
}
