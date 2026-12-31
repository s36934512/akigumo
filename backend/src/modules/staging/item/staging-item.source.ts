import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";

import { openStagingContent } from "../staging.storage.js";

const activeOrigin = {
    OR: [
        { origin: "UPLOAD", derivationId: null },
        {
            origin: "EXTRACTION",
            derivation: {
                type: "EXTRACTION",
                invalidatedAt: null,
            },
        },
    ],
} satisfies PrismaTypes.StagingItemWhereInput;

const provenance = {
    derivationId: true,
    derivation: {
        select: { sourceItemId: true },
    },
} satisfies PrismaTypes.StagingItemSelect;

export async function loadSourceChain(sessionId: string, itemIdList: string[]) {
    const select = {
        id: true,
        ...provenance,
        origin: true,
        type: true,
        status: true,
        checksum: true,
        size: true,
    } satisfies PrismaTypes.StagingItemSelect;

    type SourceItem = PrismaTypes.StagingItemGetPayload<{
        select: typeof select;
    }>;

    // A concurrent replacement must not split the chain across two generations.
    return prisma.$transaction(
        async (tx) => {
            const itemMap = new Map<string, SourceItem>();
            let pendingSet = new Set(itemIdList);

            while (pendingSet.size) {
                const itemList = await tx.stagingItem.findMany({
                    where: {
                        sessionId,
                        ...activeOrigin,
                        cleanedAt: null,
                        status: { not: "REMOVED" },
                        id: { in: [...pendingSet] },
                    },
                    select,
                });

                pendingSet = new Set();

                for (const item of itemList) {
                    itemMap.set(item.id, item);
                }

                for (const { derivation } of itemList) {
                    if (derivation && !itemMap.has(derivation.sourceItemId)) {
                        pendingSet.add(derivation.sourceItemId);
                    }
                }
            }

            return itemMap;
        },
        { isolationLevel: "RepeatableRead" },
    );
}

export function getFileOrigins(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    return tx.stagingItem.findMany({
        where: {
            sessionId,
            ...activeOrigin,
            type: "FILE",
            status: "READY",
            cleanedAt: null,
            id: { in: itemIdList },
        },
        select: {
            id: true,
            origin: true,
            ...provenance,
        },
    });
}

export async function lockFileSources(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    await tx.$queryRaw`
        SELECT id FROM staging_item
        WHERE session_id = ${sessionId}::uuid 
            AND id = ANY(${itemIdList}::uuid[])
        ORDER BY id 
        FOR SHARE
    `;

    const itemList = await tx.stagingItem.findMany({
        where: {
            sessionId,
            ...activeOrigin,
            id: { in: itemIdList },
            type: "FILE",
            status: "READY",
            cleanedAt: null,
        },
        select: {
            id: true,
            ...provenance,
            parentId: true,
            name: true,
            origin: true,
            size: true,
            checksum: true,
            physicalPath: true,
            metadata: true,
            extensionCode: true,
            mimeType: true,
        },
    });

    return itemList.map(({ physicalPath, ...item }) => ({
        ...item,
        openContent: () =>
            openStagingContent(sessionId, item.id, physicalPath, item.size),
    }));
}

export function getSourceDirectories(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    return tx.stagingItem.findMany({
        where: {
            sessionId,
            ...activeOrigin,
            type: "DIRECTORY",
            status: "READY",
            cleanedAt: null,
            id: { in: itemIdList },
        },
        select: {
            id: true,
            name: true,
            derivationId: true,
            parentId: true,
            origin: true,
        },
    });
}

export async function requireReadyFiles(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    idList: string[],
) {
    await tx.$queryRaw`
        SELECT id FROM staging_item
        WHERE session_id = ${sessionId}::uuid 
            AND id = ANY(${idList}::uuid[])
        ORDER BY id 
        FOR SHARE
    `;

    const ready = await tx.stagingItem.count({
        where: {
            sessionId,
            ...activeOrigin,
            id: { in: idList },
            type: "FILE",
            status: "READY",
            cleanedAt: null,
        },
    });

    if (ready !== idList.length) {
        throw new Error("STAGING_ITEM_NOT_READY");
    }
}
