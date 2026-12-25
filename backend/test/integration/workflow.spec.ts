import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";

import { kernelConfig } from "#app/config/kernel.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { executeKernelTask } from "#app/kernel/execution/executor.js";
import {
    handleFatalError,
    handleRetryableError,
} from "#app/kernel/execution/failure.js";
import { createDispatcher, type Task } from "#app/kernel/index.js";
import { archiveAttachWorkflowInputProcessor } from "#app/modules/archive/archive-attach/attach/attach.workflow-input.js";
import {
    machine,
    WORKFLOW_TYPE,
} from "#app/modules/archive/archive-attach/attach/workflow/attach.machine.js";
import { archiveCreateWorkflowInputProcessor as archiveCreateProcessor } from "#app/modules/archive/archive-create/archive-create.workflow-input.js";
import {
    machine as createMachine,
    WORKFLOW_TYPE as createType,
} from "#app/modules/archive/archive-create/workflow/archive-create.machine.js";
import {
    createWorkflowEngine,
    PrismaWorkflowStore,
    publishWorkflow,
    registerWorkflow,
} from "#app/workflow/index.js";

import { root } from "../support/archive.js";

const store = new PrismaWorkflowStore(prisma);
const engine = createWorkflowEngine(store);
beforeAll(() => {
    registerWorkflow({ workflowType: WORKFLOW_TYPE, machine });
    registerWorkflow({ workflowType: createType, machine: createMachine });
});
async function createInput() {
    const payload = { parentList: [root], childArchiveIdList: [randomUUID()] };
    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    });
    const row = await prisma.outbox.findFirstOrThrow({ where: { workflowId } });
    return { workflowId, row, payload };
}
function collectDispatch(taskList: Task[]) {
    return createDispatcher({
        config: kernelConfig,
        taskQueue: {
            async addBulk(batch) {
                taskList.push(...batch);
            },
        },
    });
}
test("concurrent deliveries of one result persist one graph intent and one snapshot", async () => {
    const { workflowId, row, payload } = await createInput();
    const message = {
        version: "1.0.0",
        workflowId,
        source: { outboxId: row.id, operation: row.operation },
        result: { status: "SUCCESS", data: payload },
    } as const;
    await Promise.all([engine(message), engine(message)]);
    const where = { workflowId };
    const rowList = await prisma.outbox.findMany({
        where,
        orderBy: { id: "asc" },
    });
    expect(rowList).toMatchObject([
        { id: row.id, workflowResultProcessedAt: expect.any(Date) },
        {
            operation: "GRAPH_INTENT_CREATED",
            payload: { taskName: "archive-attach", payload },
        },
    ]);
    expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        status: "SYNCING_GRAPH",
        snapshot: { value: "SYNCING_GRAPH" },
        lastError: null,
    });
    await engine({
        ...message,
        source: { operation: "GRAPH_INTENT_CREATED", outboxId: rowList[1].id },
        result: { status: "SUCCESS" },
    });
    expect(await prisma.outbox.count({ where })).toBe(2);
    expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        snapshot: { context: { nextIntent: null } },
    });
});
test("aborting a transaction releases the result claim and rolls back the transition", async () => {
    const { workflowId, row } = await createInput();
    await expect(
        store.transaction(async (tx) => {
            expect(await tx.claimWorkflowResult(row.id)).toBe(true);
            await tx.updateWorkflowState({
                workflowId,
                status: "FAILED",
                snapshot: {},
            });
            await tx.createOutbox({
                workflowId,
                operation: "ROLLBACK",
                payload: {},
            });
            throw new Error("abort");
        }),
    ).rejects.toThrow("abort");
    expect(await prisma.outbox.findMany()).toMatchObject([
        { id: row.id, workflowResultProcessedAt: null },
    ]);
    expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        status: "INIT",
        snapshot: null,
    });
});
test("unknown workflow records a durable error without overwriting the previous state", async () => {
    const { workflowId, row } = await createInput();
    await prisma.workflowState.update({
        where: { id: workflowId },
        data: { workflowType: "MISSING" },
    });
    await engine({
        version: "1.0.0",
        workflowId,
        source: { operation: row.operation, outboxId: row.id },
        result: { status: "SUCCESS" },
    });
    expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        status: "INIT",
        snapshot: null,
        lastError: expect.stringContaining("MISSING"),
    });
    expect(await prisma.outbox.count()).toBe(1);
});
test("parallel dispatch skips future work and quarantines an unrouteable record", async () => {
    const { row, workflowId, payload } = await createInput();
    const invalid = await prisma.outbox.create({
        data: { operation: "INVALID", payload: {} },
    });
    const future = await prisma.outbox.create({
        data: {
            operation: "LATER",
            payload: {},
            workflowId,
            scheduledAt: new Date(Date.now() + 3600000),
        },
    });
    const list: Task[] = [];
    const dispatch = collectDispatch(list);
    await Promise.all([dispatch(), dispatch()]);
    expect(list).toMatchObject([
        { metadata: { outboxId: row.id }, context: { workflowId }, payload },
    ]);
    expect(
        await prisma.outbox.findMany({ orderBy: { id: "asc" } }),
    ).toMatchObject([
        {
            id: row.id,
            status: "PROCESSING",
            processingId: list[0].metadata.processingId,
        },
        { id: invalid.id, status: "FAILED", processingId: null },
        { id: future.id, status: "PENDING" },
    ]);
});
test("queue outage releases the lease and a later dispatch can reclaim the task", async () => {
    const { row } = await createInput();
    const dispatch = createDispatcher({
        config: kernelConfig,
        taskQueue: {
            async addBulk() {
                throw new Error("queue offline");
            },
        },
    });
    await expect.soft(dispatch()).rejects.toThrow("queue offline");
    expect(
        await prisma.outbox.findUnique({ where: { id: row.id } }),
    ).toMatchObject({
        status: "PENDING",
        processingId: null,
        processingStartedAt: null,
    });
    const list: Task[] = [];
    await collectDispatch(list)();
    expect(list).toMatchObject([{ metadata: { outboxId: row.id } }]);
});
test("expired lease is reclaimed and stale ownership cannot fail the new attempt", async () => {
    const { row } = await createInput();
    const oldId = randomUUID(),
        where = { id: row.id };
    await prisma.outbox.update({
        where,
        data: {
            status: "PROCESSING",
            processingStartedAt: new Date(0),
            processingId: oldId,
        },
    });
    const list: Task[] = [];
    await collectDispatch(list)();
    expect(list).toHaveLength(1);
    expect(list[0].metadata.processingId).not.toBe(oldId);
    await handleFatalError({ outboxId: row.id, processingId: oldId }, "stale");
    expect(await prisma.outbox.findUnique({ where })).toMatchObject({
        status: "PROCESSING",
        attempts: 1,
        processingId: list[0].metadata.processingId,
    });
});
test("unavailable result stream schedules retry, then exhausts attempts", async () => {
    const { row } = await createInput();
    const list: Task[] = [];
    await collectDispatch(list)();
    const where = { id: row.id };
    await executeKernelTask(archiveAttachWorkflowInputProcessor, list[0], {
        async publish() {
            throw new Error("unavailable");
        },
    });
    const failed = await prisma.outbox.findUniqueOrThrow({ where });
    expect(failed).toMatchObject({
        attempts: 1,
        status: "PENDING",
        processingId: null,
        lastError: expect.stringContaining("unavailable"),
    });
    expect(failed.scheduledAt!.getTime()).toBeGreaterThan(
        failed.updatedAt.getTime(),
    );
    await prisma.outbox.update({
        where,
        data: { attempts: kernelConfig.maxAttempts - 1, scheduledAt: null },
    });
    await collectDispatch(list)();
    await handleRetryableError(list[1].metadata, "timeout", kernelConfig);
    expect(await prisma.outbox.findUnique({ where })).toMatchObject({
        status: "FAILED",
        attempts: kernelConfig.maxAttempts,
        scheduledAt: null,
        processingId: null,
    });
});
test("redelivery after result publication failure must not duplicate a created archive", async () => {
    const workflowId = await publishWorkflow({
        workflowType: createType,
        operation: "ARCHIVE_CREATE",
        payload: { name: "Once", type: "WORK", parentList: [] },
    });
    const row = await prisma.outbox.findFirstOrThrow({ where: { workflowId } });
    const list: Task[] = [];
    const dispatch = collectDispatch(list);
    await dispatch();
    await executeKernelTask(archiveCreateProcessor, list[0], {
        async publish() {
            throw new Error("lost result");
        },
    });
    await prisma.outbox.update({
        where: { id: row.id },
        data: { scheduledAt: null },
    });
    await dispatch();
    await executeKernelTask(archiveCreateProcessor, list[1], {
        publish: engine,
    });
    expect(
        await prisma.outbox.findUnique({ where: { id: row.id } }),
    ).toMatchObject({
        status: "COMPLETED",
    });
    expect({
        archives: await prisma.archive.count(),
        intents: await prisma.searchSyncOutbox.count(),
    }).toEqual({ archives: 1, intents: 1 });
});
test("concurrent dispatchers cannot claim the same pending task twice", async () => {
    const { row } = await createInput();
    const list: Task[] = [];
    const dispatch = collectDispatch(list);
    await Promise.all([dispatch(), dispatch()]);
    expect(list).toMatchObject([{ metadata: { outboxId: row.id } }]);
    expect(
        await prisma.outbox.findUnique({ where: { id: row.id } }),
    ).toMatchObject({
        processingId: list[0].metadata.processingId,
        status: "PROCESSING",
    });
});
