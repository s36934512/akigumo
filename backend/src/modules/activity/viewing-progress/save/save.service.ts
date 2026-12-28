import { HTTPException } from "hono/http-exception";
import type { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { SaveProgressSchema } from "../../activity.schema.js";

export async function saveProgress(input: z.output<typeof SaveProgressSchema>) {
    const {
        archiveId,
        sessionId,
        sequence,
        source,
        completed,
        fileId,
        pageIndex,
        positionMs,
    } = input;
    const startedAt = new Date(input.startedAt);
    const lastActiveAt = new Date(input.lastActiveAt);
    const position = { fileId, pageIndex, positionMs, completed };
    return prisma.$transaction(async (tx) => {
        // Serialize the first insert as well as subsequent updates for this archive.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${archiveId}::uuid::text, 0))`;
        const session = await tx.viewingHistory.findUnique({
            where: { id: sessionId },
        });
        if (
            session &&
            (session.archiveId !== archiveId ||
                +session.startedAt !== +startedAt)
        )
            throw new HTTPException(409, { message: "SESSION_CONFLICT" });
        if (
            session &&
            (session.endedAt ||
                session.sequence >= sequence ||
                session.lastActiveAt > lastActiveAt)
        )
            return { count: 0 };
        const change = {
            ...position,
            sequence,
            lastActiveAt,
            endedAt: input.ended ? lastActiveAt : null,
        };
        if (session)
            await tx.viewingHistory.update({
                where: { id: sessionId },
                data: change,
            });
        else
            await tx.viewingHistory.create({
                data: {
                    id: sessionId,
                    archiveId,
                    source,
                    startedAt,
                    ...change,
                },
            });
        const previous = await tx.viewingProgress.findUnique({
            where: { archiveId },
        });
        const firstViewedAt =
            previous && previous.firstViewedAt < startedAt
                ? previous.firstViewedAt
                : startedAt;
        if (
            previous &&
            previous.sessionId !== sessionId &&
            (previous.startedAt > startedAt ||
                (+previous.startedAt === +startedAt &&
                    previous.sessionId > sessionId))
        ) {
            if (firstViewedAt < previous.firstViewedAt)
                await tx.viewingProgress.update({
                    where: { archiveId },
                    data: { firstViewedAt },
                });
            return { count: 1 };
        }
        const latest = {
            ...position,
            firstViewedAt,
            lastViewedAt: lastActiveAt,
            startedAt,
            sessionId,
        };
        await tx.viewingProgress.upsert({
            where: { archiveId },
            create: { ...latest, archiveId },
            update: latest,
        });
        return { count: 1 };
    });
}
