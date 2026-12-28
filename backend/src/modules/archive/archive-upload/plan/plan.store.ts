import { randomUUID } from "node:crypto";
import path from "node:path";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

import type { Prisma } from "#app/generated/prisma/client.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { TMP, TMP_TUS } from "#app/infrastructure/storage/paths.js";

import type { RequestSchema } from "../intent/intent.schema.js";
import { hasEnoughSpace } from "./plan.disk-guard.js";
import { PLAN_TYPE, type Plan, PlanData } from "./plan.schema.js";
import { validateUploadTarget } from "./plan.target.js";

export const planDir = (id: string) => path.join(TMP, "upload-plans", id);
export const stagedPath = (id: string, itemId: string) =>
    path.join(planDir(id), itemId, "original");
export const conflict = (message: string) =>
    new HTTPException(409, { message });
export const encodePlan = (data: Plan) =>
    JSON.parse(JSON.stringify(data)) as Prisma.InputJsonValue;
export async function loadPlan(
    id: string,
    db: Prisma.TransactionClient = prisma,
) {
    const row = await db.workflowState.findFirst({
        where: { id, workflowType: PLAN_TYPE },
    });
    if (!row) throw new HTTPException(404, { message: "找不到上傳計畫" });
    return { ...row, data: PlanData.parse(row.data) };
}
export type PlanRow = Awaited<ReturnType<typeof loadPlan>>;
export async function lockPlan(tx: Prisma.TransactionClient, id: string) {
    await tx.$queryRaw`SELECT id FROM workflow_state WHERE id=${id}::uuid AND workflow_type=${PLAN_TYPE} FOR UPDATE`;
    return loadPlan(id, tx);
}
export async function createPlan(input: z.infer<typeof RequestSchema>) {
    const { parent, fileList, operation, compression } = input;
    const target =
        parent.type === "ARCHIVE" && operation
            ? { archiveId: parent.archiveId, operation, compression }
            : undefined;
    if (target) await validateUploadTarget(target);
    const size = fileList.reduce((n, f) => n + f.size, 0);
    if (
        fileList.length > 10000 ||
        size > 10 * 1024 ** 3 ||
        !(await hasEnoughSpace(TMP_TUS, size))
    )
        throw new HTTPException(400, { message: "超過上傳數量或暫存空間限制" });
    const uploadList = fileList.map((f) => {
        const metadata = f.metadata;
        const relative =
            metadata &&
            typeof metadata === "object" &&
            !Array.isArray(metadata) &&
            typeof metadata.path === "string"
                ? metadata.path
                : f.name;
        if (
            !f.name.trim() ||
            /[\\/\0]/.test(f.name) ||
            relative.length > 4096 ||
            relative
                .split("/")
                .some(
                    (s) => !s || s === "." || s === ".." || /[\\:\0]/.test(s),
                ) ||
            path.posix.basename(relative) !== f.name
        )
            throw new HTTPException(400, { message: "無效檔名或相對路徑" });
        return {
            id: randomUUID(),
            token: f.id,
            name: f.name,
            path: relative,
            size: f.size,
            done: false,
        };
    });
    const id = randomUUID();
    await prisma.workflowState.create({
        data: {
            id,
            workflowType: PLAN_TYPE,
            status: "PREPARING",
            data: encodePlan({
                target,
                uploadList,
                itemList: [],
                expiresAt: Date.now() + 86400000,
                current: null,
            }),
        },
    });
    return { workflowId: id, planId: id };
}

// The client token is scoped to the plan. Only server-issued ids become file paths.
export async function bindTransfer(
    planId: string,
    token: string,
    uploadId: string,
    size: number | undefined,
    finish: boolean,
) {
    await prisma.$transaction(async (tx) => {
        const row = await lockPlan(tx, planId);
        const slot = row.data.uploadList.find((f) => f.token === token);
        if (
            row.status !== "PREPARING" ||
            row.data.expiresAt <= Date.now() ||
            !slot ||
            slot.size !== size ||
            !/^[-_a-zA-Z0-9]+$/.test(uploadId) ||
            (finish ? slot.uploadId !== uploadId : !!slot.uploadId)
        )
            throw conflict("上傳項目或計畫無效");
        slot.uploadId = uploadId;
        slot.done = finish;
        await tx.workflowState.update({
            where: { id: planId },
            data: { data: encodePlan(row.data) },
        });
    });
}
