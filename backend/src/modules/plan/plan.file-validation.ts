import { lstat } from "node:fs/promises";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { calculateChecksum } from "#app/modules/archive/archive-integration/index.js";
import { loadSourceChain } from "#app/modules/staging/index.js";

import type { FilePlanItem } from "./plan.payload.schema.js";
import type { ValidationContext } from "./plan.validation-context.js";

async function verifyStoredFile(file: {
    physicalPath: string;
    size: bigint;
    checksum: string;
}) {
    try {
        const stat = await lstat(file.physicalPath, { bigint: true });

        return (
            stat.isFile() &&
            stat.size === file.size &&
            (await calculateChecksum(file.physicalPath)) === file.checksum
        );
    } catch {
        return false;
    }
}

export async function validateFileDecisions(
    sessionId: string,
    filePlan: FilePlanItem[],
    requiredFileMap: Map<string, string>,
    ctx: ValidationContext,
) {
    const decisionMap = new Map<string, string>();
    const fileIdSet = new Set(requiredFileMap.keys());

    for (const [index, decision] of filePlan.entries()) {
        if (decision.type !== "CREATE") {
            fileIdSet.add(decision.fileId);
        }

        for (const [offset, id] of decision.stagingItemIdList.entries()) {
            const path = `filePlan[${index}].stagingItemIdList[${offset}]`;

            if (decisionMap.has(id)) {
                ctx.report("DUPLICATE_DECISION", path, id, decision.ref);
            }

            decisionMap.set(id, path);
        }
    }

    const [itemMap, fileList] = await Promise.all([
        loadSourceChain(sessionId, [...decisionMap.keys()]),
        prisma.file.findMany({
            where: {
                id: { in: [...fileIdSet] },
            },
            select: {
                id: true,
                checksum: true,
                size: true,
                storageStatus: true,
                physicalPath: true,
            },
        }),
    ]);

    const fileMap = new Map(fileList.map((file) => [file.id, file]));

    for (const [fileId, path] of requiredFileMap) {
        if (fileMap.get(fileId)?.storageStatus !== "AVAILABLE") {
            ctx.report("FILE_UNAVAILABLE", path, fileId);
        } else {
            ctx.expect({ type: "FILE_AVAILABLE", fileId });
        }
    }

    // Each source has a single predecessor. Check shared tails only once.
    const checkedSet = new Set<string>();

    for (const [startId, path] of decisionMap) {
        const chainSet = new Set<string>();
        let id: string | null = startId;

        while (id && !checkedSet.has(id)) {
            if (chainSet.has(id)) {
                ctx.report("SOURCE_CYCLE", path, startId, id);
                break;
            }

            chainSet.add(id);
            const item = itemMap.get(id);

            if (!item) {
                ctx.report("ITEM_NOT_IN_SESSION", path, id);
                break;
            }

            if (!decisionMap.has(id)) {
                ctx.report("MISSING_FILE_DECISION", path, id, startId);
            }

            if (
                item.type !== "FILE" ||
                item.status !== "READY" ||
                item.size === null ||
                item.size < 0n ||
                !item.checksum ||
                !/^[a-f0-9]{64}$/.test(item.checksum)
            ) {
                ctx.report("ITEM_NOT_READY", path, id);
            } else {
                ctx.expect({ type: "STAGING_ITEM_READY", stagingItemId: id });
            }

            if ((item.origin === "EXTRACTION") !== (item.derivation !== null)) {
                ctx.report("INVALID_SOURCE_CHAIN", path, id);
            }

            id = item.derivation?.sourceItemId ?? null;
        }

        for (const checkedId of chainSet) {
            checkedSet.add(checkedId);
        }
    }

    for (const [index, decision] of filePlan.entries()) {
        const path = `filePlan[${index}]`;
        const first = itemMap.get(decision.stagingItemIdList[0]);

        for (const [offset, id] of decision.stagingItemIdList.entries()) {
            const item = itemMap.get(id);

            if (
                first &&
                item &&
                (item.checksum !== first.checksum || item.size !== first.size)
            ) {
                ctx.report(
                    "ITEM_CONTENT_MISMATCH",
                    `${path}.stagingItemIdList[${offset}]`,
                    id,
                    decision.ref,
                );
            }
        }

        if (decision.type === "CREATE") {
            continue;
        }

        const { fileId } = decision;
        const file = fileMap.get(fileId);

        if (!file) {
            ctx.report("FILE_NOT_FOUND", `${path}.fileId`, fileId);
        } else if (
            first &&
            (file.checksum !== first.checksum || file.size !== first.size)
        ) {
            ctx.report(
                "FILE_CONTENT_MISMATCH",
                `${path}.fileId`,
                fileId,
                decision.ref,
            );
        } else if (decision.type === "REUSE") {
            if (file.storageStatus !== "AVAILABLE") {
                ctx.report("FILE_UNAVAILABLE", path, fileId);
            } else {
                ctx.expect({ type: "FILE_AVAILABLE", fileId });
            }
        } else if (file.storageStatus === "AVAILABLE") {
            if (ctx.stage !== "PRE_EXECUTION") {
                ctx.report("RESTORE_NOT_REQUIRED", path, fileId);
            } else if (await verifyStoredFile(file)) {
                ctx.satisfiedRestoreIdSet.add(fileId);
            } else {
                ctx.report("RESTORE_VERIFICATION_FAILED", path, fileId);
            }
        }
    }
}
