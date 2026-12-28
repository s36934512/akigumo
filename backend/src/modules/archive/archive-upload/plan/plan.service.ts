import path from "node:path";
import fs from "fs-extra";
import type { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import { TMP_PROCESS, TMP_TUS } from "#app/infrastructure/storage/paths.js";

import { confirmPlan } from "./plan.execute.js";
import { preparePlan } from "./plan.prepare.js";
import { reconcilePlan, retryPlan } from "./plan.recovery.js";
import { PLAN_TYPE, type PlanRequest, PlanStatus } from "./plan.schema.js";
import {
    conflict,
    encodePlan,
    loadPlan,
    type PlanRow,
    planDir,
    stagedPath,
} from "./plan.store.js";

const unconfirmed = ["PREPARING", "ANALYZING", "READY"];
const terminal = ["CANCELLED", "EXPIRED", "COMPLETED", "FAILED"];
async function cleanupPlan(row: PlanRow) {
    if (
        !terminal.includes(row.status) ||
        row.data.cleaned ||
        activeSet.has(row.id)
    )
        return;
    for (const slot of row.data.uploadList) {
        if (!slot.uploadId) continue;
        const source = path.join(TMP_TUS, slot.uploadId);
        await fs.remove(source);
        await fs.remove(source + ".json");
    }
    // Only unlink abandoned promotions pointing at our own staged inode.
    if (!row.data.runId)
        for (const item of row.data.itemList) {
            const physical = path.join(TMP_PROCESS, item.id, "original");
            if (!(await fs.pathExists(physical))) continue;
            const source = await fs.stat(stagedPath(row.id, item.id));
            const promoted = await fs.stat(physical);
            if (source.dev === promoted.dev && source.ino === promoted.ino) {
                await fs.unlink(physical);
                await fs.rmdir(path.dirname(physical)).catch(() => undefined);
            }
        }
    await fs.remove(planDir(row.id));
    await prisma.workflowState.updateMany({
        where: {
            id: row.id,
            status: row.status,
            schemaVersion: row.schemaVersion,
        },
        data: { data: encodePlan({ ...row.data, cleaned: true }) },
    });
}
async function endPlan(id: string, status: "EXPIRED" | "CANCELLED") {
    const update = await prisma.workflowState.updateMany({
        where: { id, workflowType: PLAN_TYPE, status: { in: unconfirmed } },
        data: { status, lastError: null },
    });
    const row = await loadPlan(id);
    if (!update.count && row.status !== status)
        throw conflict("計畫已執行或結束");
    if (!activeSet.has(id)) await cleanupPlan(row);
}
const activeSet = new Set<string>();
async function analyzePlan(row: PlanRow) {
    const claim = await prisma.workflowState.updateMany({
        where: {
            id: row.id,
            status: row.status,
            schemaVersion: row.schemaVersion,
            updatedAt: row.updatedAt,
        },
        data: {
            status: "ANALYZING",
            schemaVersion: { increment: 1 },
            snapshot: { parsed: 0 },
        },
    });
    if (!claim.count) return;
    row.schemaVersion++;
    activeSet.add(row.id);
    const where = {
        id: row.id,
        status: "ANALYZING",
        schemaVersion: row.schemaVersion,
    };
    try {
        const data = await preparePlan(row);
        await prisma.workflowState.updateMany({
            where,
            data: { status: "READY", data: encodePlan(data), lastError: null },
        });
    } catch (error) {
        logger.warn({ err: error, planId: row.id }, "上傳計畫解析失敗");
        const message =
            error instanceof Error &&
            /^(壓縮|計畫|解壓|暫存|僅支援|偵測)/.test(error.message)
                ? error.message
                : "檔案遺失、格式錯誤或壓縮內容不安全";
        await prisma.workflowState.updateMany({
            where,
            data: { status: "FAILED", lastError: message },
        });
    } finally {
        activeSet.delete(row.id);
        await cleanupPlan(await loadPlan(row.id));
    }
}

async function advancePlan(id: string, analysisSet: Set<Promise<void>>) {
    const row = await loadPlan(id);
    if (unconfirmed.includes(row.status) && row.data.expiresAt <= Date.now())
        return endPlan(id, "EXPIRED");
    if (row.status === "EXECUTING") await reconcilePlan(row);
    else if (
        (row.status === "PREPARING" &&
            row.data.uploadList.every((f) => f.done)) ||
        (row.status === "ANALYZING" &&
            !activeSet.has(id) &&
            Date.now() - row.updatedAt.getTime() > 900000)
    ) {
        if (analysisSet.size >= 2) return;
        const job = analyzePlan(row)
            .catch((err) => {
                logger.warn({ err, id }, "Upload Plan analysis");
            })
            .finally(() => {
                analysisSet.delete(job);
            });
        analysisSet.add(job);
    } else await cleanupPlan(row);
}
export function startPlanMaintenance() {
    const analysisSet = new Set<Promise<void>>();
    let running: Promise<void> | undefined;
    async function sweep() {
        const list = await prisma.$queryRaw<{ id: string }[]>`
 SELECT id FROM workflow_state WHERE workflow_type=${PLAN_TYPE}
 AND (status IN ('PREPARING','ANALYZING','EXECUTING') OR (status='READY' AND (data->>'expiresAt')::bigint<=${Date.now()}::bigint)
 OR (status IN ('FAILED','COMPLETED','CANCELLED','EXPIRED') AND data->>'cleaned' IS DISTINCT FROM 'true'))
 ORDER BY updated_at`;
        for (const { id } of list) {
            try {
                await advancePlan(id, analysisSet);
            } catch (err) {
                logger.warn({ err, id }, "Upload Plan recovery");
            }
        }
    }
    function tick() {
        running ??= sweep()
            .catch((err) => {
                logger.error({ err }, "Upload Plan maintenance");
            })
            .finally(() => {
                running = undefined;
            });
    }
    const timer = setInterval(tick, 2000);
    tick();
    return async () => {
        clearInterval(timer);
        await running;
        await Promise.all(analysisSet);
    };
}

export async function handlePlanCommand(input: z.infer<typeof PlanRequest>) {
    const { planId, command } = input;
    let row = await loadPlan(planId);
    if (unconfirmed.includes(row.status) && row.data.expiresAt <= Date.now()) {
        await endPlan(planId, "EXPIRED");
        if (command !== "READ") throw conflict("計畫已過期");
    } else if (command === "CANCEL") await endPlan(planId, "CANCELLED");
    else if (command === "CONFIRM")
        await confirmPlan(row, input.selectedIdList ?? []);
    else if (command === "RETRY") await retryPlan(planId);
    else if (row.status === "EXECUTING") await reconcilePlan(row);
    row = await loadPlan(planId);
    const { data } = row;
    const parsing = row.status === "ANALYZING";
    return {
        planId,
        status: PlanStatus.parse(parsing ? "PREPARING" : row.status),
        target: data.target,
        expiresAt: data.expiresAt,
        uploaded: data.uploadList.filter((f) => f.done).length,
        total: data.uploadList.length,
        parsed:
            parsing &&
            row.snapshot &&
            typeof row.snapshot === "object" &&
            "parsed" in row.snapshot
                ? Number(row.snapshot.parsed)
                : (data.parsed ?? 0),
        itemList: data.itemList,
        current: data.current,
        error: parsing ? null : row.lastError,
        retryable: data.retryable ?? false,
    };
}
