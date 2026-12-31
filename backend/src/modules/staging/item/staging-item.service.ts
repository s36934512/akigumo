import { HTTPException } from "hono/http-exception";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { StagingItem } from "#generated/prisma/client.js";

import { touchStagingSession } from "../session/staging-session.service.js";
import { invalidateDerivation } from "../staging-derivation.service.js";
import {
    lockStagingItems,
    stagingProtection,
} from "../staging-protection.service.js";
import type {
    CreateItemInput,
    UpdateItemInput,
} from "./staging-item.schema.js";

const itemRelations = {
    derivation: {
        select: {
            sourceItemId: true,
            sourceItem: {
                select: { name: true },
            },
        },
    },
} satisfies PrismaTypes.StagingItemInclude;

type StagingItemWithSource = PrismaTypes.StagingItemGetPayload<{
    include: typeof itemRelations;
}>;

export function mapItemToResponse(item: StagingItemWithSource) {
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
        derivationId: item.derivationId,
        derivation: item.derivation && {
            sourceItemId: item.derivation.sourceItemId,
            sourceName: item.derivation.sourceItem.name,
        },
        checksum: item.checksum,
        extensionCode: item.extensionCode,
        mimeType: item.mimeType,
        metadata: item.metadata,
        size: size?.toString() ?? null,
        createdAt: createdAt.toISOString(),
    };
}

async function requireActiveItem(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    const item = await tx.stagingItem.findFirst({
        include: itemRelations,
        where: {
            id: itemId,
            sessionId,
            status: { not: "REMOVED" },
        },
    });

    if (!item) {
        throw new HTTPException(404, { message: "找不到暫存項目" });
    }

    return item;
}

async function validateParentDirectory(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    parentId: string,
    movingItem?: StagingItem,
) {
    const visitedSet = new Set<string>();

    if (movingItem) {
        visitedSet.add(movingItem.id);
    }

    let currentId: string | null = parentId;

    while (currentId) {
        const directory: { id: string; parentId: string | null } | null =
            await tx.stagingItem.findFirst({
                where: {
                    id: currentId,
                    sessionId,
                    type: "DIRECTORY",
                    status: "READY",
                    origin: movingItem?.origin ?? "UPLOAD",
                    derivationId: movingItem?.derivationId ?? null,
                },
                select: {
                    id: true,
                    parentId: true,
                },
            });

        if (!directory) {
            throw new HTTPException(400, { message: "無效的上層目錄" });
        }

        if (visitedSet.has(directory.id)) {
            throw new HTTPException(409, { message: "目錄不可形成循環" });
        }

        visitedSet.add(directory.id);
        currentId = directory.parentId;
    }
}

export function createStagingItem(sessionId: string, input: CreateItemInput) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        if (input.parentId) {
            await validateParentDirectory(tx, sessionId, input.parentId);
        }

        return tx.stagingItem.create({
            include: itemRelations,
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

export function listStagingItems(sessionId: string) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        return tx.stagingItem.findMany({
            include: itemRelations,
            where: {
                sessionId,
                status: { not: "REMOVED" },
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });
    });
}

export async function listStagingItemChildren(
    sessionId: string,
    parentId: string,
    page: number,
    pageSize: number,
) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const parent = await requireActiveItem(tx, sessionId, parentId);

        if (parent.type !== "DIRECTORY" || parent.status !== "READY") {
            throw new HTTPException(400, { message: "無效的上層目錄" });
        }

        const where = {
            sessionId,
            parentId,
            status: { not: "REMOVED" },
        } satisfies PrismaTypes.StagingItemWhereInput;

        const total = await tx.stagingItem.count({ where });
        const itemList = await tx.stagingItem.findMany({
            include: itemRelations,
            where,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            skip: (page - 1) * pageSize,
            take: pageSize,
        });

        return { page, pageSize, total, itemList };
    });
}

export function getStagingItem(sessionId: string, itemId: string) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        return requireActiveItem(tx, sessionId, itemId);
    });
}

export async function getStagingItemPreview(sessionId: string, itemId: string) {
    const item = await getStagingItem(sessionId, itemId);

    if (item.type !== "FILE") {
        throw new HTTPException(404, { message: "找不到預覽項目" });
    }

    const { id, name, mimeType, size, checksum, status } = item;

    return {
        id,
        name,
        mimeType,
        size: size?.toString() ?? null,
        checksum,
        status,
    };
}

export function updateStagingItem(
    sessionId: string,
    itemId: string,
    input: UpdateItemInput,
) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        await lockStagingItems(tx, sessionId, [itemId]);

        const item = await requireActiveItem(tx, sessionId, itemId);

        if (await stagingProtection.isProtected(tx, sessionId, itemId)) {
            throw new HTTPException(409, { message: "項目仍受保護" });
        }

        if (input.parentId) {
            await validateParentDirectory(tx, sessionId, input.parentId, item);
        }

        return tx.stagingItem.update({
            include: itemRelations,
            where: {
                id: item.id,
                sessionId,
            },
            data: {
                name: input.name,
                parentId: input.parentId,
            },
        });
    });
}

export function removeStagingItem(sessionId: string, itemId: string) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        await lockStagingItems(tx, sessionId, [itemId]);

        const item = await requireActiveItem(tx, sessionId, itemId);

        if (await stagingProtection.isProtected(tx, sessionId, itemId)) {
            throw new HTTPException(409, { message: "項目仍受保護" });
        }

        const dependent = await tx.stagingItem.findFirst({
            where: {
                sessionId,
                status: { not: "REMOVED" },
                OR: [
                    { parentId: item.id },
                    {
                        derivation: {
                            sourceItemId: item.id,
                            invalidatedAt: null,
                        },
                    },
                ],
            },
            select: { id: true },
        });

        if (dependent) {
            throw new HTTPException(409, {
                message:
                    item.type === "DIRECTORY"
                        ? "目錄仍包含子項目"
                        : "檔案仍是解壓縮來源",
            });
        }

        const activeList = await tx.stagingDerivation.findMany({
            where: {
                sessionId,
                sourceItemId: item.id,
                invalidatedAt: null,
            },
            select: { id: true },
        });

        for (const batch of activeList) {
            await invalidateDerivation(tx, sessionId, batch.id);
        }

        return tx.stagingItem.update({
            include: itemRelations,
            where: {
                id: item.id,
                sessionId,
            },
            data: {
                status: "REMOVED",
                removedAt: new Date(),
            },
        });
    });
}
