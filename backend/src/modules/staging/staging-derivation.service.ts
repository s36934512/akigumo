import { HTTPException } from "hono/http-exception";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    Prisma,
    type StagingDerivationType,
} from "#generated/prisma/client.js";

import {
    type ItemMetadata,
    normalizeMetadata,
    requireSameMetadata,
} from "./item/staging-item.preparation.js";
import {
    type ExtractionWorkspace,
    ensureStagingLink,
    verifyStagingFile,
} from "./staging.storage.js";
import {
    lockStagingItems,
    lockStagingSession,
} from "./staging-protection.service.js";

type Transaction = PrismaTypes.TransactionClient;

export function getActiveDerivation(
    tx: Transaction,
    sessionId: string,
    sourceItemId: string,
    type: StagingDerivationType,
) {
    return tx.stagingDerivation.findFirst({
        where: {
            sessionId,
            sourceItemId,
            type,
            invalidatedAt: null,
        },
    });
}

export function listDerivationHistory(
    tx: Transaction,
    sessionId: string,
    sourceItemId: string,
    type: StagingDerivationType,
) {
    return tx.stagingDerivation.findMany({
        where: {
            sessionId,
            sourceItemId,
            type,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: {
            items: {
                select: {
                    id: true,
                    parentId: true,
                    name: true,
                    status: true,
                },
            },
        },
    });
}

export async function invalidateDerivation(
    tx: Transaction,
    sessionId: string,
    derivationId: string,
) {
    await lockStagingSession(tx, sessionId);

    const root = await tx.stagingDerivation.findUniqueOrThrow({
        where: {
            sessionId,
            id: derivationId,
        },
    });

    if (root.invalidatedAt) {
        return;
    }

    // Follow provenance, independent of directory placement. UNION bounds cycles.
    const batchList = await tx.$queryRaw<{ id: string }[]>`
        WITH RECURSIVE affected(id) AS (
            SELECT ${root.id}::uuid
            UNION
            SELECT d.id FROM affected a
            JOIN staging_item i ON i.derivation_id = a.id 
                AND i.session_id = ${sessionId}::uuid
            JOIN staging_derivation d ON d.source_item_id = i.id 
                AND d.session_id = i.session_id
            WHERE d.invalidated_at IS NULL
        )
        SELECT id FROM affected
    `;

    const batchIdList = batchList.map(({ id }) => id);
    const itemList = await tx.stagingItem.findMany({
        where: {
            sessionId,
            derivationId: { in: batchIdList },
        },
        select: { id: true },
    });

    const itemIdList = itemList.map(({ id }) => id);

    if (itemIdList.includes(root.sourceItemId)) {
        throw new Error("DERIVATION_CYCLE");
    }

    const targetList = [root.sourceItemId, ...itemIdList];

    await lockStagingItems(tx, sessionId, targetList);

    const protection = await tx.stagingProtection.findFirst({
        where: {
            sessionId,
            releasedAt: null,
            OR: [
                { itemId: null },
                { itemId: root.sourceItemId },
                { item: { derivationId: { in: batchIdList } } },
            ],
        },
        select: { id: true },
    });

    if (protection) {
        throw new HTTPException(409, { message: "來源或衍生項目仍受保護" });
    }

    const invalidatedAt = new Date();

    await tx.stagingItem.updateMany({
        where: {
            sessionId,
            derivationId: { in: batchIdList },
            status: { not: "REMOVED" },
        },
        data: {
            status: "REMOVED",
            removedAt: invalidatedAt,
        },
    });

    await tx.stagingDerivation.updateMany({
        where: {
            sessionId,
            id: { in: batchIdList },
            invalidatedAt: null,
        },
        data: {
            invalidatedAt,
        },
    });
}

type ExtractedItem = {
    id: string;
    name: string;
    parentId: string | null;
} & (
    | { type: "DIRECTORY" }
    | ({ type: "FILE"; physicalPath: string; size: bigint } & ItemMetadata)
);

export async function publishDerivation(
    tx: Transaction,
    sessionId: string,
    sourceItemId: string,
    workspace: ExtractionWorkspace,
    tree: { itemList: ExtractedItem[] },
) {
    await lockStagingSession(tx, sessionId);

    const source = await tx.stagingItem.findFirst({
        where: {
            id: sourceItemId,
            sessionId,
            type: "FILE",
            status: "READY",
            cleanedAt: null,
            session: {
                status: "OPEN",
                cleanedAt: null,
                expiresAt: { gt: new Date() },
            },
            OR: [{ origin: "UPLOAD" }, { derivation: { invalidatedAt: null } }],
        },
        select: { id: true },
    });

    if (!source) {
        throw new HTTPException(409, { message: "解壓縮來源已失效" });
    }

    const directorySet = new Set<string>();
    const itemSet = new Set<string>();

    for (const item of tree.itemList) {
        if (itemSet.has(item.id) || item.id === sourceItemId) {
            throw new Error("DUPLICATE_EXTRACTION_ITEM");
        }

        if (item.parentId !== null && !directorySet.has(item.parentId)) {
            throw new Error("INVALID_EXTRACTION_PARENT");
        }

        itemSet.add(item.id);

        if (item.type === "DIRECTORY") {
            directorySet.add(item.id);
        }
    }

    const { derivationId } = workspace;
    const active = await getActiveDerivation(
        tx,
        sessionId,
        sourceItemId,
        "EXTRACTION",
    );
    const replay = active?.id === derivationId;

    if (
        !replay &&
        (await tx.stagingDerivation.findUnique({
            where: { id: derivationId },
            select: { id: true },
        }))
    ) {
        throw new HTTPException(409, { message: "不可重新發布歷史批次" });
    }

    if (active && !replay) {
        await invalidateDerivation(tx, sessionId, active.id);
    } else {
        await lockStagingItems(tx, sessionId, [sourceItemId]);
    }

    const existingList = replay
        ? await tx.stagingItem.findMany({ where: { sessionId, derivationId } })
        : [];
    const existingMap = new Map(existingList.map((item) => [item.id, item]));

    if (replay && existingMap.size !== itemSet.size) {
        throw new Error("EXTRACTION_ITEM_CONFLICT");
    }

    if (!replay) {
        await tx.stagingDerivation.create({
            data: {
                id: derivationId,
                sessionId,
                sourceItemId,
                type: "EXTRACTION",
            },
        });
    }

    const itemList: PrismaTypes.StagingItemCreateManyInput[] = [];

    for (const item of tree.itemList) {
        const existing = existingMap.get(item.id);
        if (replay) {
            if (
                existing?.origin !== "EXTRACTION" ||
                existing.status !== "READY" ||
                existing.cleanedAt ||
                existing.type !== item.type ||
                existing.name !== item.name ||
                existing.parentId !== item.parentId
            ) {
                throw new Error("EXTRACTION_ITEM_CONFLICT");
            }

            if (item.type === "FILE") {
                requireSameMetadata(existing, item);

                if (existing.size !== item.size) {
                    throw new Error("EXTRACTION_SIZE_CONFLICT");
                }

                await verifyStagingFile(
                    sessionId,
                    item.id,
                    existing.physicalPath,
                    existing.size,
                );
            }

            continue;
        }

        const row: PrismaTypes.StagingItemCreateManyInput = {
            id: item.id,
            name: item.name,
            type: item.type,
            parentId: item.parentId,
            sessionId,
            derivationId,
            status: "READY",
            origin: "EXTRACTION",
        };

        if (item.type === "DIRECTORY") {
            itemList.push(row);
            continue;
        }

        const values = normalizeMetadata(item);
        const physicalPath = await ensureStagingLink(
            {
                sessionId,
                itemId: item.id,
                sourcePath: item.physicalPath,
                size: item.size,
            },
            workspace,
            false,
        );
        itemList.push({
            ...row,
            ...values,
            metadata: values.metadata ?? Prisma.DbNull,
            physicalPath,
            size: item.size,
        });
    }

    if (itemList.length) {
        await tx.stagingItem.createMany({ data: itemList });
    }

    return derivationId;
}
