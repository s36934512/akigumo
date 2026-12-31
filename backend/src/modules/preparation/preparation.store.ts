import { randomUUID } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import { v5 } from "uuid";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import {
    getExtractionSource,
    getStagingContentState,
    lockStagingItems,
    type ProtectionOwner,
    stagingProtection,
    touchStagingSession,
} from "#app/modules/staging/index.js";
import { Prisma, type WorkflowState } from "#generated/prisma/client.js";

import {
    analysisInput,
    analysisOperation,
    analysisWorkflowType,
    extractionInput,
    extractionOperation,
    extractionState,
    extractionWorkflowType,
    type TaskParams,
    taskData,
    taskStatus,
} from "./preparation.schema.js";

const preparationTypeFilter = {
    in: [analysisWorkflowType, extractionWorkflowType],
};

export function preparationOwner(
    sessionId: string,
    taskId: string,
): ProtectionOwner {
    return { sessionId, ownerType: "PREPARATION", ownerId: taskId };
}

export function buildAnalysisWorkflow(sessionId: string, itemId: string) {
    return {
        id: v5(analysisWorkflowType, itemId),
        correlationId: sessionId,
        workflowType: analysisWorkflowType,
        status: "PENDING",
        data: analysisInput.parse({
            type: "ANALYZE",
            sessionId,
            itemId,
            attemptId: randomUUID(),
        }),
    };
}

function mapTask(row: WorkflowState) {
    const data = taskData.parse(row.data);
    return {
        id: row.id,
        ...data,
        required: data.type === "ANALYZE",
        status: taskStatus.parse(row.status),
        lastError: row.lastError,
    };
}

export function listTasks(sessionId: string) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const taskList = await tx.workflowState.findMany({
            where: {
                correlationId: sessionId,
                workflowType: preparationTypeFilter,
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });

        return taskList.map(mapTask);
    });
}

export async function enqueueExtraction(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
    retry?: WorkflowState,
) {
    await lockStagingItems(tx, sessionId, [itemId]);

    const source = await getExtractionSource(tx, sessionId, itemId);

    if (!source) {
        throw new HTTPException(404, { message: "找不到解壓縮來源" });
    }

    if (
        source.type !== "FILE" ||
        source.status !== "READY" ||
        source.extensionCode !== "zip"
    ) {
        throw new HTTPException(409, { message: "僅能解壓已準備好的 ZIP" });
    }

    const existing =
        retry ??
        (await tx.workflowState.findFirst({
            where: {
                workflowType: extractionWorkflowType,
                correlationId: sessionId,
                data: { path: ["itemId"], equals: source.id },
            },
        }));
    const workflowId = existing?.id ?? randomUUID();

    if (!retry && existing && existing.status !== "SUCCEEDED") {
        return existing;
    }

    const previous = retry ? extractionState.parse(retry.data) : null;
    const payload = extractionInput.parse({
        type: "EXTRACT",
        sessionId,
        itemId: source.id,
        attemptId: randomUUID(),
        derivationId: previous?.derivationId ?? randomUUID(),
    });
    const data = {
        ...payload,
        workspaceId: previous?.workspaceId ?? null,
        processingId: null,
    };

    await stagingProtection.acquire(
        tx,
        preparationOwner(sessionId, workflowId),
        source.id,
    );

    if (existing) {
        await tx.outbox.updateMany({
            where: {
                workflowId,
                operation: extractionOperation,
                workflowResultProcessedAt: null,
            },
            data: { workflowResultProcessedAt: new Date() },
        });
    }

    const workflow = existing
        ? await tx.workflowState.update({
              where: {
                  id: workflowId,
                  workflowType: extractionWorkflowType,
                  status: existing.status,
              },
              data: {
                  data,
                  status: "PENDING",
                  snapshot: Prisma.DbNull,
                  lastError: null,
              },
          })
        : await tx.workflowState.create({
              data: {
                  id: workflowId,
                  correlationId: sessionId,
                  workflowType: extractionWorkflowType,
                  status: "PENDING",
                  data,
              },
          });

    await tx.outbox.create({
        data: {
            workflowId,
            operation: extractionOperation,
            payload,
        },
    });

    return workflow;
}

export function requestExtraction(sessionId: string, itemId: string) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        return mapTask(await enqueueExtraction(tx, sessionId, itemId));
    });
}

export function changeTask(
    { sessionId, taskId }: TaskParams,
    action: "retry" | "cancel",
) {
    return prisma.$transaction(async (tx) => {
        await touchStagingSession(tx, sessionId);

        const where = {
            id: taskId,
            correlationId: sessionId,
            workflowType: preparationTypeFilter,
        };
        const row = await tx.workflowState.findFirst({ where });

        if (!row) {
            throw new HTTPException(404, { message: "找不到準備任務" });
        }

        const task = mapTask(row);

        await lockStagingItems(tx, sessionId, [task.itemId]);

        if (action === "retry") {
            if (task.status !== "FAILED" && task.status !== "CANCELLED") {
                throw new HTTPException(409, { message: "此任務無須重試" });
            }

            const workflow =
                task.type === "ANALYZE"
                    ? await scheduleAnalysis(tx, sessionId, task.itemId, row.id)
                    : await enqueueExtraction(tx, sessionId, task.itemId, row);

            return mapTask(workflow);
        }

        if (
            task.type !== "EXTRACT" ||
            !["RUNNING", "PENDING"].includes(task.status)
        ) {
            throw new HTTPException(409, { message: "無法取消此任務" });
        }

        const queued = await tx.outbox.updateMany({
            where: {
                workflowId: task.id,
                operation: extractionOperation,
                status: "PENDING",
                workflowResultProcessedAt: null,
            },
            data: {
                status: "COMPLETED",
                workflowResultProcessedAt: new Date(),
            },
        });

        const status =
            task.status === "RUNNING" && !queued.count
                ? "CANCELLING"
                : "CANCELLED";

        if (status === "CANCELLED") {
            await stagingProtection.release(
                tx,
                preparationOwner(sessionId, task.id),
                task.itemId,
            );
        }

        const updated = await tx.workflowState.update({
            where: {
                ...where,
                status: row.status,
            },
            data: {
                status,
                lastError: null,
            },
        });

        return mapTask(updated);
    });
}

async function scheduleAnalysis(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
    retryWorkflowId?: string,
) {
    const task = buildAnalysisWorkflow(sessionId, itemId);
    const workflowId = retryWorkflowId ?? task.id;

    await stagingProtection.acquire(
        tx,
        preparationOwner(sessionId, workflowId),
        itemId,
    );

    const item = await getStagingContentState(tx, sessionId, itemId);

    if (
        item.type !== "FILE" ||
        item.status !== "AVAILABLE" ||
        !item.physicalPath
    ) {
        throw new HTTPException(409, { message: "檔案無法分析" });
    }

    if (retryWorkflowId) {
        // Fence a delayed result before resetting the machine for the next attempt.
        await tx.outbox.updateMany({
            where: {
                workflowId,
                operation: analysisOperation,
                workflowResultProcessedAt: null,
            },
            data: { workflowResultProcessedAt: new Date() },
        });
    }

    const workflow = retryWorkflowId
        ? await tx.workflowState.update({
              where: {
                  id: workflowId,
                  correlationId: sessionId,
                  workflowType: analysisWorkflowType,
                  status: { in: ["FAILED", "CANCELLED"] },
              },
              data: {
                  data: task.data,
                  status: "PENDING",
                  snapshot: Prisma.DbNull,
                  lastError: null,
              },
          })
        : await tx.workflowState.create({ data: task });

    await tx.outbox.create({
        data: { workflowId, operation: analysisOperation, payload: task.data },
    });

    return workflow;
}

export async function enqueueAnalysis(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    itemId: string,
) {
    await scheduleAnalysis(tx, sessionId, itemId);
}

const activeStatuses = ["PENDING", "RUNNING", "CANCELLING"];
export async function getPreparationStatus(sessionId: string) {
    const preparations = await prisma.workflowState.findMany({
        where: {
            correlationId: sessionId,
            workflowType: preparationTypeFilter,
        },
        select: { status: true },
    });

    const active = preparations.find(({ status }) =>
        activeStatuses.includes(status),
    );

    if (active) {
        return taskStatus.parse(active.status);
    }

    if (preparations.some(({ status }) => status === "FAILED")) {
        return "FAILED";
    }

    if (preparations.some(({ status }) => status === "SUCCEEDED")) {
        return "SUCCEEDED";
    }

    if (preparations.some(({ status }) => status === "CANCELLED")) {
        return "CANCELLED";
    }

    return "NONE";
}
