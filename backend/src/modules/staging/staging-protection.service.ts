import { HTTPException } from "hono/http-exception";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import type { StagingProtectionOwnerType } from "#generated/prisma/client.js";

type Transaction = PrismaTypes.TransactionClient;

export interface ProtectionOwner {
    sessionId: string;
    ownerType: StagingProtectionOwnerType;
    ownerId: string;
}

export function lockStagingSession(tx: Transaction, sessionId: string) {
    return tx.$queryRaw`
        SELECT id FROM staging_session
        WHERE id = ${sessionId}::uuid 
        FOR UPDATE
    `;
}

// Take these locks before locking any task, execution or workflow row.
export async function lockStagingItems(
    tx: Transaction,
    sessionId: string,
    itemIdList: string[],
) {
    await lockStagingSession(tx, sessionId);

    if (!itemIdList.length) {
        return;
    }

    await tx.$queryRaw`
        SELECT id FROM staging_item
        WHERE session_id = ${sessionId}::uuid 
            AND id = ANY(${itemIdList}::uuid[])
        ORDER BY id
        FOR UPDATE
    `;
}

async function lockOwner(tx: Transaction, owner: ProtectionOwner) {
    await lockStagingSession(tx, owner.sessionId);

    await tx.$queryRaw`
        SELECT i.id FROM staging_item i
        JOIN staging_protection p ON p.session_id = i.session_id 
            AND p.item_id = i.id
        WHERE p.session_id = ${owner.sessionId}::uuid 
            AND p.released_at IS NULL
            AND p.owner_type = ${owner.ownerType}::"StagingProtectionOwnerType"
            AND p.owner_id = ${owner.ownerId}
        ORDER BY i.id 
        FOR UPDATE OF i
    `;
}

async function acquire(
    tx: Transaction,
    owner: ProtectionOwner,
    target: string | null | (string | null)[],
) {
    const targetList = Array.isArray(target) ? target : [target];
    const targetSet = new Set(
        targetList.map((id) => (id === null ? null : id.toLowerCase())),
    );
    const itemIdList = [...targetSet].filter((id) => id !== null);

    await lockStagingItems(tx, owner.sessionId, itemIdList);

    const session = await tx.stagingSession.findFirst({
        where: {
            id: owner.sessionId,
            status: "OPEN",
            expiresAt: { gt: new Date() },
            cleanedAt: null,
        },
        select: { id: true },
    });

    if (!session) {
        throw new HTTPException(409, { message: "暫存工作階段已結束或過期" });
    }

    if (itemIdList.length) {
        const count = await tx.stagingItem.count({
            where: {
                sessionId: owner.sessionId,
                id: { in: itemIdList },
                status: { not: "REMOVED" },
                cleanedAt: null,
            },
        });

        if (count !== itemIdList.length) {
            throw new HTTPException(409, { message: "暫存項目不存在或已移除" });
        }
    }

    return tx.stagingProtection.createMany({
        data: [...targetSet].map((itemId) => ({ ...owner, itemId })),
        skipDuplicates: true,
    });
}

async function release(
    tx: Transaction,
    owner: ProtectionOwner,
    itemId: string | null,
) {
    await lockStagingItems(
        tx,
        owner.sessionId,
        itemId === null ? [] : [itemId],
    );

    return tx.stagingProtection.updateMany({
        where: {
            ...owner,
            itemId,
            releasedAt: null,
        },
        data: { releasedAt: new Date() },
    });
}

async function releaseOwner(tx: Transaction, owner: ProtectionOwner) {
    await lockOwner(tx, owner);

    return tx.stagingProtection.updateMany({
        where: {
            ...owner,
            releasedAt: null,
        },
        data: { releasedAt: new Date() },
    });
}

async function isProtected(
    tx: Transaction,
    sessionId: string,
    itemId?: string,
) {
    const protection = await tx.stagingProtection.findFirst({
        where: {
            sessionId,
            releasedAt: null,
            ...(itemId !== undefined && { OR: [{ itemId: null }, { itemId }] }),
        },
        select: { id: true },
    });

    return protection !== null;
}

async function requireTargets(
    tx: Transaction,
    owner: ProtectionOwner,
    targetList: (string | null)[],
) {
    const activeList = await tx.stagingProtection.findMany({
        where: {
            ...owner,
            releasedAt: null,
        },
        select: { itemId: true },
    });

    const activeSet = new Set(activeList.map(({ itemId }) => itemId));

    if (
        targetList.some(
            (id) => !activeSet.has(id === null ? null : id.toLowerCase()),
        )
    ) {
        throw new Error("STAGING_PROTECTION_MISSING");
    }
}

function listOwners(ownerType: StagingProtectionOwnerType) {
    return prisma.stagingProtection.findMany({
        where: {
            ownerType,
            releasedAt: null,
        },
        distinct: ["sessionId", "ownerId"],
        select: {
            sessionId: true,
            ownerId: true,
            ownerType: true,
        },
    });
}

export const stagingProtection = {
    listOwners,
    acquire,
    release,
    releaseOwner,
    isProtected,
    lockOwner,
    requireTargets,
};
