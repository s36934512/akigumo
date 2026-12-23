import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "fs-extra";
import { HTTPException } from "hono/http-exception";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { TMP_PROCESS } from "#app/infrastructure/storage/paths.js";
import { calculateChecksum } from "../../../archive-integration/core/checksum.js";
import { WORKFLOW_TYPE } from "../../machine/machine.js";
import { ARCHIVE_UPLOAD_INTENT } from "../processor/workflow-input.js";
import { readDependencies } from "./prepare.js";
import type { Item, Plan } from "./schema.js";
import {
    conflict,
    encodePlan,
    lockPlan,
    type PlanRow,
    stagedPath,
} from "./store.js";

export function selectPlanItems(plan: Plan, selected: string[]) {
    const itemMap = new Map(plan.itemList.map((i) => [i.id, i]));
    const unique = new Set(selected);
    if (
        !selected.length ||
        unique.size !== selected.length ||
        selected.some(
            (id) => !itemMap.has(id) || itemMap.get(id)?.sourceOnly,
        ) ||
        (plan.target?.operation === "NEW_VERSION" && selected.length !== 1)
    )
        throw new HTTPException(400, { message: "請選擇有效且不重複的項目" });
    // Sources follow their selected descendants and cannot be submitted separately.
    const orderedMap = new Map<string, Item>();
    function includeItem(item: Item | undefined) {
        if (!item) throw conflict("計畫缺少來源項目");
        if (orderedMap.has(item.id)) return;
        if (item.sourceId) includeItem(itemMap.get(item.sourceId));
        orderedMap.set(item.id, item);
    }
    if (plan.target?.operation === "APPEND_FILES") {
        for (const id of selected) includeItem(itemMap.get(id));
    } else
        for (const item of plan.itemList)
            if (unique.has(item.id)) includeItem(item);
    return [...orderedMap.values()];
}

export async function confirmPlan(row: PlanRow, selected: string[]) {
    if (row.data.runId) return;
    if (row.status !== "READY" || row.data.expiresAt <= Date.now())
        throw conflict("計畫未就緒或已過期");
    const list = selectPlanItems(row.data, selected);
    const version = row.data.target?.operation === "NEW_VERSION";
    // Do expensive integrity checks before taking a PostgreSQL row lock.
    for (const item of list) {
        const file = stagedPath(row.id, item.id);
        if (
            !(await fs.pathExists(file)) ||
            (await fs.stat(file)).size !== item.size ||
            (await calculateChecksum(file)) !== item.checksum
        )
            throw conflict("暫存檔已變更，請取消並重新上傳");
    }
    const runId = randomUUID();
    await prisma.$transaction(
        async (tx) => {
            const { data, status } = await lockPlan(tx, row.id);
            if (data.runId) return;
            if (status !== "READY" || data.expiresAt <= Date.now())
                throw conflict("計畫已失效");
            if (data.target)
                await tx.$queryRaw`SELECT id FROM archive WHERE id=${data.target.archiveId}::uuid FOR UPDATE`;
            if ((await readDependencies(data, tx)).stamp !== data.stamp)
                throw conflict("目標內容或順序已改變，請取消並重新產生計畫");
            const fileList = [];
            for (const item of list) {
                const physicalPath = path.join(
                    TMP_PROCESS,
                    item.id,
                    "original",
                );
                await fs.ensureDir(path.dirname(physicalPath));
                // A previous aborted transaction may have left the same hard link.
                const input = stagedPath(row.id, item.id);
                if (await fs.pathExists(physicalPath)) {
                    if (
                        (await fs.stat(physicalPath)).ino !==
                        (await fs.stat(input)).ino
                    )
                        throw conflict("暫存檔衝突");
                } else await fs.link(input, physicalPath);
                fileList.push({
                    id: item.id,
                    originalName: item.name,
                    physicalPath,
                    size: item.size,
                    checksum: item.checksum,
                    mimeType: item.mimeType,
                    extensionCode: item.extension,
                    isOriginal: !item.sourceId,
                    metadata: {
                        ...data.metadataMap?.[item.id],
                        path: item.path,
                    },
                    createdByWorkflowId: runId,
                });
            }
            const archiveList = version
                ? []
                : list.flatMap((i) => [
                      {
                          id: i.id,
                          name: i.name,
                          type: "FILE_CONTAINER" as const,
                          status: "PROCESSING" as const,
                      },
                      ...(i.workId
                          ? [
                                {
                                    id: i.workId,
                                    name: i.workName ?? i.name,
                                    type: "WORK" as const,
                                    status: "PROCESSING" as const,
                                },
                            ]
                          : []),
                  ]);
            await tx.file.createMany({ data: fileList });
            if (archiveList.length)
                await tx.archive.createMany({ data: archiveList });
            await enqueueBatch(
                tx,
                archiveList.map((i) => ({
                    entityType: "ARCHIVE",
                    entityId: i.id,
                    operation: "UPSERT",
                })),
            );
            data.runId = runId;
            data.selectedIdList = list.map((i) => i.id);
            const selectedSet = new Set(data.selectedIdList);
            data.itemList = [
                ...list,
                ...data.itemList.filter((item) => !selectedSet.has(item.id)),
            ];
            delete data.metadataMap;
            for (const item of data.itemList)
                item.result = selectedSet.has(item.id) ? "PENDING" : "SKIP";
            await tx.workflowState.update({
                where: { id: row.id },
                data: { status: "EXECUTING", data: encodePlan(data) },
            });
            await tx.workflowState.create({
                data: {
                    id: runId,
                    workflowType: WORKFLOW_TYPE,
                    status: "INIT",
                    correlationId: row.id,
                },
            });
            await tx.outbox.create({
                data: {
                    workflowId: runId,
                    operation: ARCHIVE_UPLOAD_INTENT,
                    payload: {
                        planId: row.id,
                        parent: data.target
                            ? {
                                  type: "ARCHIVE",
                                  archiveId: data.target.archiveId,
                              }
                            : { type: "ROOT" },
                        ...(version
                            ? {
                                  target: {
                                      ...data.target,
                                      expectedDisplayId: data.displayId,
                                  },
                              }
                            : {}),
                        fileIdList: data.selectedIdList,
                    },
                },
            });
        },
        { timeout: 120000 },
    );
}
