import { HTTPException } from "hono/http-exception";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { UploadItem } from "#generated/prisma/client.js";

import { touchUploadSession } from "../session/upload-session.service.js";
import type { CreateItemInput } from "./upload-item.schema.js";

export function mapItemToResponse(item: UploadItem) {
    const {
        id,
        sessionId,
        parentId,
        name,
        type,
        origin,
        status,
        size,
        createdAt,
    } = item;
    return {
        id,
        sessionId,
        parentId,
        name,
        type,
        origin,
        status,
        sourceItemId: item.sourceItemId,
        transferId: item.transferId,
        checksum: item.checksum,
        extensionCode: item.extensionCode,
        mimeType: item.mimeType,
        metadata: item.metadata,
        size: size?.toString() ?? null,
        createdAt: createdAt.toISOString(),
    };
}

export function createUploadItem(sessionId: string, input: CreateItemInput) {
    return prisma.$transaction(async (tx) => {
        await touchUploadSession(tx, sessionId);
        // A new database-generated ID can only point to an existing directory.
        // Parent links cannot be changed through this API.
        if (input.parentId) {
            const parent = await tx.uploadItem.findFirst({
                where: {
                    id: input.parentId,
                    sessionId,
                    type: "DIRECTORY",
                    origin: "UPLOAD",
                    status: "READY",
                },
                select: { id: true },
            });
            if (!parent)
                throw new HTTPException(400, { message: "無效的上層目錄" });
        }
        return tx.uploadItem.create({
            data: {
                sessionId,
                parentId: input.parentId,
                name: input.name,
                type: input.type,
                origin: "UPLOAD",
                status: input.type === "DIRECTORY" ? "READY" : "PENDING",
            },
        });
    });
}

export function listUploadItems(sessionId: string) {
    return prisma.$transaction(async (tx) => {
        await touchUploadSession(tx, sessionId);
        return tx.uploadItem.findMany({
            where: { sessionId },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });
    });
}

export async function listUploadItemChildren(
    sessionId: string,
    parentId: string,
    page: number,
    pageSize: number,
) {
    const [total, itemList] = await prisma.$transaction([
        prisma.uploadItem.count({ where: { sessionId, parentId } }),
        prisma.uploadItem.findMany({
            where: { sessionId, parentId },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            skip: (page - 1) * pageSize,
            take: pageSize,
        }),
    ]);
    return { page, pageSize, total, itemList };
}

export async function getUploadItemPreview(sessionId: string, itemId: string) {
    const item = await prisma.uploadItem.findFirst({
        where: { id: itemId, sessionId, type: "FILE" },
        select: {
            id: true,
            name: true,
            mimeType: true,
            size: true,
            checksum: true,
            status: true,
        },
    });
    if (!item) throw new HTTPException(404, { message: "找不到預覽項目" });
    return { ...item, size: item.size?.toString() ?? null };
}

export async function removeUploadItem(
    sessionId: string,
    itemId: string,
    isProtected: (
        tx: PrismaTypes.TransactionClient,
        itemId: string,
    ) => Promise<boolean>,
) {
    return prisma.$transaction(async (tx) => {
        await touchUploadSession(tx, sessionId);
        const item = await tx.uploadItem.findFirst({
            where: { id: itemId, sessionId },
            select: {
                id: true,
                type: true,
                origin: true,
                status: true,
                sourceItemId: true,
            },
        });
        if (!item) throw new HTTPException(404, { message: "找不到上傳項目" });
        const [childCount, extractedSourceCount, protectedItem] =
            await Promise.all([
                item.type === "DIRECTORY"
                    ? tx.uploadItem.count({ where: { parentId: item.id } })
                    : 0,
                item.origin === "UPLOAD" && item.type === "FILE"
                    ? tx.uploadItem.count({
                          where: { sourceItemId: item.id },
                      })
                    : 0,
                isProtected(tx, item.id),
            ]);
        if (childCount)
            throw new HTTPException(409, { message: "目錄仍包含子項目" });
        if (extractedSourceCount)
            throw new HTTPException(409, { message: "檔案仍是解壓縮來源" });
        if (protectedItem)
            throw new HTTPException(409, { message: "項目仍受執行保護" });
        const removed = await tx.uploadItem.updateMany({
            where: {
                id: itemId,
                sessionId,
                status: { not: "PREPARING" },
            },
            data: { status: "REMOVED" },
        });
        if (!removed.count)
            throw new HTTPException(409, { message: "項目目前無法移除" });
        return tx.uploadItem.findUniqueOrThrow({ where: { id: itemId } });
    });
}
