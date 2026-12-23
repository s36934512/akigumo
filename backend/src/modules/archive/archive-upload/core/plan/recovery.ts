import { Prisma } from "#app/generated/prisma/client.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { sseEventPublisher } from "#app/infrastructure/sse/index.js";
import { ARCHIVE_INTEGRATION } from "../../../archive-integration/core/processor/workflow-input.js";
import { ARCHIVE_UPLOAD_INTENT } from "../processor/workflow-input.js";
import { validateUploadTarget } from "../target.js";
import { readDependencies } from "./prepare.js";
import { conflict, encodePlan, lockPlan, type PlanRow } from "./store.js";

// Return the failing stage, never a worker exception containing a storage path.
async function failureReason(workflowId: string) {
    const task = await prisma.outbox.findFirst({
        where: { workflowId, status: "FAILED" },
        orderBy: { id: "desc" },
        select: { operation: true },
    });
    switch (task?.operation) {
        case "ARCHIVE_TRANSCODE":
            return "圖片轉檔失敗";
        case "ARCHIVE_FINALIZE_STORAGE":
            return "檔案儲存失敗";
        case "ARCHIVE_DISPATCH":
            return "檔案分派失敗";
        default:
            return task
                ? task.operation + " 執行失敗"
                : "關係同步失敗，請檢查目標是否已變更";
    }
}
// Exhausted transport retries may leave a failed outbox without a workflow result.
// Claim that result exactly once, racing safely with late delivery by the kernel.
async function recoverFailedTasks(idList: string[]) {
    if (!idList.length) return;
    const taskList = await prisma.outbox.findMany({
        where: {
            workflowId: { in: idList },
            status: "FAILED",
            workflowResultProcessedAt: null,
            updatedAt: { lt: new Date(Date.now() - 30000) },
        },
        select: { id: true, workflowId: true, operation: true },
    });
    for (const task of taskList) {
        if (!task.workflowId) continue;
        const workflowId = task.workflowId;
        await prisma.$transaction(async (tx) => {
            const claim = await tx.outbox.updateMany({
                where: {
                    id: task.id,
                    status: "FAILED",
                    workflowResultProcessedAt: null,
                },
                data: { workflowResultProcessedAt: new Date() },
            });
            if (claim.count)
                await tx.workflowState.updateMany({
                    where: {
                        id: workflowId,
                        status: { notIn: ["SUCCESS", "FAILED"] },
                    },
                    data: {
                        status: "FAILED",
                        lastError: task.operation + " 執行失敗",
                    },
                });
        });
    }
}
export async function reconcilePlan(row: PlanRow) {
    const { data, id } = row;
    if (!data.runId || !data.selectedIdList) return;
    const runList = await prisma.workflowState.findMany({
        where: { id: { in: [data.runId, ...data.selectedIdList] } },
        select: { id: true, status: true },
    });
    await recoverFailedTasks(
        runList
            .filter((r) => r.status !== "FAILED" && r.status !== "SUCCESS")
            .map((r) => r.id),
    );
    const runMap = new Map(runList.map((r) => [r.id, r]));
    const main = runMap.get(data.runId);
    if (!main) return;
    const failed = main.status === "FAILED";
    if (!failed && main.status !== "SUCCESS") return;
    const mainError = failed ? await failureReason(main.id) : null;
    let changed = false;
    for (const item of data.itemList) {
        if (item.result === "SKIP") continue;
        const state = failed ? main : runMap.get(item.id);
        const result =
            state?.status === "SUCCESS"
                ? "SUCCESS"
                : state?.status === "FAILED"
                  ? "FAILED"
                  : "PENDING";
        if (item.result !== result) changed = true;
        item.result = result;
        if (result === "FAILED" && !item.error)
            item.error = mainError ?? (await failureReason(item.id));
    }
    const pending = data.itemList.some((i) => i.result === "PENDING");
    if (pending && !changed) return;
    const error = data.itemList.find((i) => i.result === "FAILED")?.error;
    data.retryable = !pending && !!error;
    const status = pending ? "EXECUTING" : error ? "FAILED" : "COMPLETED";
    const updated = await prisma.$transaction(async (tx) => {
        const claim = await tx.workflowState.updateMany({
            where: {
                id,
                status: "EXECUTING",
                schemaVersion: row.schemaVersion,
            },
            data: {
                status,
                data: encodePlan(data),
                schemaVersion: { increment: 1 },
                lastError: error ?? null,
            },
        });
        if (!claim.count || pending) return false;
        if (data.target?.operation !== "NEW_VERSION") {
            for (const [result, archiveStatus] of [
                ["SUCCESS", "ACTIVE"],
                ["FAILED", "FAILED"],
            ] as const) {
                const idList = data.itemList
                    .filter((i) => i.result === result)
                    .flatMap((i) => (i.workId ? [i.id, i.workId] : [i.id]));
                if (!idList.length) continue;
                const list = await tx.archive.updateManyAndReturn({
                    where: {
                        id: { in: idList },
                        status: { in: ["PROCESSING", "FAILED"] },
                    },
                    data: { status: archiveStatus },
                    select: { id: true },
                });
                await enqueueBatch(
                    tx,
                    list.map((a) => ({
                        entityType: "ARCHIVE",
                        entityId: a.id,
                        operation: "UPSERT",
                    })),
                );
            }
        }
        return true;
    });
    if (updated)
        await sseEventPublisher.publish({
            timestamp: Date.now(),
            type: "ARCHIVE_CHANGED",
            payload: {
                id: data.target?.archiveId ?? data.selectedIdList[0],
                upload: { fileId: data.selectedIdList[0], succeeded: !error },
            },
        });
}

export async function retryPlan(id: string) {
    await prisma.$transaction(
        async (tx) => {
            const row = await lockPlan(tx, id);
            const { data } = row;
            if (row.status === "EXECUTING") return;
            if (!data.retryable || !data.runId || row.status !== "FAILED")
                throw conflict("無法重試此計畫");
            if (data.target) await validateUploadTarget(data.target, tx);
            const main = await tx.workflowState.findUniqueOrThrow({
                where: { id: data.runId },
            });
            if (
                (main.status === "FAILED" ||
                    data.target?.operation === "NEW_VERSION") &&
                (await readDependencies(data, tx)).stamp !== data.stamp
            ) {
                // Both operations change their own precondition on graph commit.
                // A replay is safe only if the graph already contains this exact
                // batch/version. The graph worker then skips the committed write.
                const result = await driver.executeQuery(
                    data.target?.operation === "NEW_VERSION"
                        ? "MATCH (:FileContainer {id:$target})-[:CONTAINS]->(:File {id:$first}) RETURN true"
                        : "MATCH (a:Archive {id:$first}) WHERE a.uploadPlanId=$id RETURN a.id",
                    {
                        first: data.selectedIdList?.[0],
                        id,
                        target: data.target?.archiveId ?? null,
                    },
                    { database: "neo4j" },
                );
                if (!result.records.length)
                    throw conflict("目標已改變，請重新建立計畫");
            }
            const failedList = data.itemList.filter(
                (i) => i.result === "FAILED",
            );
            const idList =
                main.status === "FAILED"
                    ? [data.runId]
                    : failedList.map((i) => i.id);
            for (const workflowId of idList) {
                const operation =
                    workflowId === data.runId
                        ? ARCHIVE_UPLOAD_INTENT
                        : ARCHIVE_INTEGRATION;
                const event = await tx.outbox.findFirstOrThrow({
                    where: { workflowId, operation },
                    orderBy: { id: "asc" },
                });
                const reset = await tx.workflowState.updateMany({
                    where: { id: workflowId, status: "FAILED" },
                    data: {
                        snapshot: Prisma.DbNull,
                        lastError: null,
                        status: "INIT",
                    },
                });
                if (!reset.count) throw conflict("工作流程已變更");
                await tx.outbox.create({
                    data: {
                        workflowId,
                        operation,
                        payload: event.payload as Prisma.InputJsonValue,
                    },
                });
            }
            for (const item of failedList) {
                item.result = "PENDING";
                delete item.error;
            }
            data.retryable = false;
            await tx.workflowState.update({
                where: { id },
                data: {
                    data: encodePlan(data),
                    lastError: null,
                    status: "EXECUTING",
                    schemaVersion: { increment: 1 },
                },
            });
        },
        { timeout: 60000 },
    );
}
