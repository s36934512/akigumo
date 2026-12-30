import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";

export async function loadSourceChain(sessionId: string, itemIdList: string[]) {
    const select = {
        id: true,
        sourceItemId: true,
        origin: true,
        type: true,
        status: true,
        checksum: true,
        size: true,
    } satisfies PrismaTypes.UploadItemSelect;
    const loadItems = (idList: string[]) =>
        prisma.uploadItem.findMany({
            where: { sessionId, id: { in: idList } },
            select,
        });
    const itemMap = new Map<
        string,
        Awaited<ReturnType<typeof loadItems>>[number]
    >();
    const visitedSet = new Set<string>();
    let pendingSet = new Set(itemIdList);
    while (pendingSet.size) {
        const batchList = [...pendingSet];
        pendingSet = new Set();
        for (const id of batchList) visitedSet.add(id);
        for (const item of await loadItems(batchList)) {
            itemMap.set(item.id, item);
            if (item.sourceItemId && !visitedSet.has(item.sourceItemId)) {
                pendingSet.add(item.sourceItemId);
            }
        }
    }
    return itemMap;
}

export function getFileOrigins(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    return tx.uploadItem.findMany({
        where: { sessionId, type: "FILE", id: { in: itemIdList } },
        select: { id: true, origin: true, sourceItemId: true },
    });
}
export async function lockFileSources(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    await tx.$queryRaw`
        SELECT id FROM upload_item
        WHERE session_id = ${sessionId}::uuid AND id = ANY(${itemIdList}::uuid[])
        ORDER BY id FOR SHARE
    `;
    const itemList = await tx.uploadItem.findMany({
        where: {
            sessionId,
            id: { in: itemIdList },
            type: "FILE",
            status: "READY",
        },
        select: {
            id: true,
            sourceItemId: true,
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
    return itemList;
}
export function getSourceDirectories(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemIdList: string[],
) {
    return tx.uploadItem.findMany({
        where: {
            sessionId,
            type: "DIRECTORY",
            status: "READY",
            id: { in: itemIdList },
        },
        select: {
            id: true,
            name: true,
            sourceItemId: true,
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
    await tx.$queryRaw`SELECT id FROM upload_item WHERE id = ANY(${idList}::uuid[]) ORDER BY id FOR SHARE`;
    const ready = await tx.uploadItem.count({
        where: {
            sessionId,
            id: { in: idList },
            type: "FILE",
            status: "READY",
        },
    });
    if (ready !== idList.length) throw new Error("UPLOAD_ITEM_NOT_READY");
}
