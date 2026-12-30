import { link, mkdir, open, rm, stat, unlink } from "node:fs/promises";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { HTTPException } from "hono/http-exception";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { TMP_UPLOADS } from "#app/infrastructure/storage/paths.js";

import {
    idleTimeoutMs,
    touchUploadSession,
} from "../session/upload-session.service.js";

async function claimUploadItem(sessionId: string, itemId: string) {
    await prisma.$transaction(async (tx) => {
        await touchUploadSession(tx, sessionId);
        const { count } = await tx.uploadItem.updateMany({
            where: {
                id: itemId,
                sessionId,
                type: "FILE",
                origin: "UPLOAD",
                status: "PENDING",
                physicalPath: null,
            },
            data: { status: "RECEIVING" },
        });
        if (count) return;
        const item = await tx.uploadItem.findFirst({
            where: { id: itemId, sessionId, origin: "UPLOAD" },
            select: { id: true },
        });
        if (!item) throw new HTTPException(404, { message: "找不到上傳項目" });
        throw new HTTPException(409, { message: "此項目無法接收內容" });
    });
}

async function* readUploadBody(
    request: Request,
    sessionId: string,
    signal: AbortSignal,
) {
    signal.throwIfAborted();
    const reader = request.body?.getReader();
    if (!reader) return;
    // A failed destination must also interrupt an outstanding request read.
    const cancelRead = () => {
        void reader.cancel().catch(() => undefined);
    };
    signal.addEventListener("abort", cancelRead, { once: true });
    let nextRefresh = Date.now() + idleTimeoutMs / 2;
    try {
        while (true) {
            const chunk = await reader.read();
            signal.throwIfAborted();
            if (chunk.done) break;
            if (Date.now() >= nextRefresh) {
                await touchUploadSession(prisma, sessionId);
                nextRefresh = Date.now() + idleTimeoutMs / 2;
            }
            yield chunk.value;
        }
    } finally {
        signal.removeEventListener("abort", cancelRead);
        reader.releaseLock();
    }
}

export async function receiveUploadItem(
    sessionId: string,
    itemId: string,
    request: Request,
    enqueueAnalysis: (
        tx: PrismaTypes.TransactionClient,
        sessionId: string,
        itemId: string,
    ) => Promise<void>,
) {
    const directory = join(TMP_UPLOADS, sessionId);
    const physicalPath = join(directory, itemId);
    const partialPath = `${physicalPath}.part`;
    const receiving = {
        id: itemId,
        sessionId,
        status: "RECEIVING",
    } satisfies PrismaTypes.UploadItemWhereUniqueInput;

    await claimUploadItem(sessionId, itemId);
    let published = false;
    try {
        await mkdir(directory, { recursive: true });
        const handle = await open(partialPath, "wx", 0o600);
        let size: bigint;
        try {
            await pipeline(
                (options) =>
                    readUploadBody(
                        request,
                        sessionId,
                        options?.signal ?? request.signal,
                    ),
                handle.createWriteStream(),
                { signal: request.signal },
            );
            size = (await stat(partialPath, { bigint: true })).size;
            const length = request.headers.get("content-length");
            if (
                length !== null &&
                (!/^\d+$/.test(length) || BigInt(length) !== size)
            ) {
                throw new HTTPException(400, { message: "接收長度不符" });
            }
            // link fails on EEXIST, unlike rename which may replace an existing file.
            await link(partialPath, physicalPath);
            published = true;
        } finally {
            await rm(partialPath, { force: true });
        }

        return await prisma.$transaction(async (tx) => {
            await touchUploadSession(tx, sessionId);
            const item = await tx.uploadItem.update({
                where: receiving,
                data: { status: "PREPARING", physicalPath, size },
            });
            await enqueueAnalysis(tx, sessionId, item.id);
            return item;
        });
    } catch (error) {
        // An ambiguous commit may already have made the complete file visible.
        const { count } = await prisma.uploadItem.updateMany({
            where: receiving,
            data: { status: "FAILED" },
        });
        if (published && count) await unlink(physicalPath);
        throw error;
    }
}
