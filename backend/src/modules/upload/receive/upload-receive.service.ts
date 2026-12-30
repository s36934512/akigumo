import { link, lstat, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Upload } from "@tus/server";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { TMP_UPLOADS } from "#app/infrastructure/storage/paths.js";
import { Prisma } from "#generated/prisma/client.js";

import { touchUploadSession } from "../session/upload-session.service.js";

export type EnqueueAnalysis = (
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) => Promise<void>;

export async function publishTransfer(
    upload: Upload,
    enqueueAnalysis: EnqueueAnalysis,
) {
    const binding = getTransferBinding(upload);

    const { sessionId, id } = binding;
    const source = upload.storage?.path;

    if (!source || upload.size === undefined || upload.offset !== upload.size)
        throw new HTTPException(409, { message: "傳輸尚未完成" });

    const size = BigInt(upload.size);
    const directory = join(TMP_UPLOADS, sessionId);
    const physicalPath = join(directory, id);

    await prisma.$transaction(async (tx) => {
        await touchUploadSession(tx, sessionId);

        const item = await tx.uploadItem.findFirst({
            where: binding,
            select: {
                status: true,
                physicalPath: true,
                size: true,
            },
        });

        if (
            item?.physicalPath === physicalPath &&
            item.size === size &&
            item.status !== "REMOVED"
        )
            return;
        if (item?.status !== "RECEIVING" || item.physicalPath)
            throw new HTTPException(409, { message: "無效的傳輸狀態" });

        const original = await lstat(source, { bigint: true });
        if (!original.isFile() || original.size !== size)
            throw new Error("INVALID_TRANSFER_SIZE");

        await mkdir(directory, { recursive: true });

        try {
            await link(source, physicalPath);
        } catch (error) {
            if (
                !(
                    error instanceof Error &&
                    "code" in error &&
                    error.code === "EEXIST"
                )
            )
                throw error;

            // The link may survive a rolled back transaction or a process restart.
            const existing = await lstat(physicalPath, { bigint: true });
            if (
                !existing.isFile() ||
                existing.dev !== original.dev ||
                existing.ino !== original.ino
            )
                throw error;
        }

        await tx.uploadItem.update({
            where: {
                ...binding,
                status: "RECEIVING",
            },
            data: {
                status: "PREPARING",
                physicalPath,
                size,
            },
        });

        await enqueueAnalysis(tx, sessionId, id);
    });
}

const transferMetadata = z.strictObject({
    sessionId: z.uuid().toLowerCase(),
    itemId: z.uuid().toLowerCase(),
});

export function getTransferBinding(upload: Upload) {
    const result = transferMetadata.safeParse(upload.metadata);

    if (!result.success)
        throw new HTTPException(400, { message: "無效的傳輸識別碼" });

    const { sessionId, itemId } = result.data;

    return {
        sessionId,
        id: itemId,
        type: "FILE",
        origin: "UPLOAD",
        transferId: upload.id,
    } as const;
}

export async function bindUploadTransfer(upload: Upload) {
    const binding = getTransferBinding(upload);

    await prisma.$transaction(async (tx) => {
        await touchUploadSession(tx, binding.sessionId);

        const { count } = await tx.uploadItem.updateMany({
            where: {
                ...binding,
                transferId: null,
                physicalPath: null,
                OR: [
                    { status: "PENDING" },
                    {
                        status: "FAILED",
                        lastError: { path: ["code"], equals: "TRANSFER_LOST" },
                    },
                ],
            },
            data: {
                status: "RECEIVING",
                lastError: Prisma.DbNull,
                transferId: binding.transferId,
            },
        });

        if (!count)
            throw new HTTPException(409, { message: "此項目無法建立傳輸" });
    });
}
