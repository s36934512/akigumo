import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { createActor } from "xstate";

import {
    GraphOperationResultSchema,
    WorkflowResultSchema,
} from "#app/contracts/index.js";
import { decodeStreamMessage } from "#app/infrastructure/redis-stream/decoder.js";
import { NonRetryableError } from "#app/kernel/execution/error.js";
import { toErrorDetail } from "#app/kernel/execution/error-detail.js";
import { machine } from "#app/modules/archive/archive-attach/attach/workflow/attach.machine.js";

const data = {
    parentList: [{ type: "ROOT" as const }],
    childArchiveIdList: [randomUUID()],
};

test("graph acknowledgement clears intent but only the operation result completes attach", () => {
    const actor = createActor(machine).start();
    actor.send({ type: "ARCHIVE_ATTACH_SUCCEEDED", data });
    expect(actor.getSnapshot().context.nextIntent).toEqual({
        operation: "GRAPH_INTENT_CREATED",
        payload: { taskName: "archive-attach", payload: data },
    });
    actor.send({ type: "GRAPH_INTENT_CREATED_SUCCEEDED", data: undefined });
    expect(actor.getSnapshot()).toMatchObject({
        value: "SYNCING_GRAPH",
        context: { nextIntent: null },
    });
    actor.send({ type: "GRAPH_OPERATION_RESULT_SUCCEEDED", data: undefined });
    expect(actor.getSnapshot()).toMatchObject({
        status: "done",
        value: "SUCCESS",
        context: { nextIntent: null },
    });
});
test("out of order graph completion fails closed, late input cannot revive the actor", () => {
    const actor = createActor(machine).start();
    actor.send({ type: "GRAPH_OPERATION_RESULT_SUCCEEDED", data: undefined });
    actor.send({ type: "ARCHIVE_ATTACH_SUCCEEDED", data });
    expect(actor.getSnapshot()).toMatchObject({
        value: "FAILED",
        status: "done",
        context: { nextIntent: null },
    });
});
test("terminal graph failure preserves error details without scheduling another write", () => {
    const actor = createActor(machine).start();
    actor.send({ type: "ARCHIVE_ATTACH_SUCCEEDED", data });
    const error = { code: "PARENT_MISSING", message: "parent missing" };
    actor.send({ type: "GRAPH_OPERATION_RESULT_FAILED", error });
    expect(actor.getSnapshot()).toMatchObject({
        value: "FAILED",
        context: { error, nextIntent: null },
    });
    expect(toErrorDetail(new NonRetryableError("worker", error))).toEqual(
        error,
    );
    expect(toErrorDetail(new NonRetryableError("worker", 42))).toEqual({
        code: "KERNEL_NON_RETRYABLE_ERROR",
        message: "worker",
        details: 42,
    });
});
test("stream payload preserves 64-bit source ids and enforces result versions and failure envelopes", () => {
    const id = "9007199254740993";
    const base = { version: "1.0.0", workflowId: randomUUID() };
    const event = {
        ...base,
        source: { operation: "ARCHIVE_ATTACH", outboxId: id },
        result: { status: "SUCCESS", data },
    };
    const decoded = decodeStreamMessage([
        "1-0",
        ["payload", JSON.stringify(event)],
    ]);
    expect(WorkflowResultSchema.parse(decoded.payload)).toEqual({
        ...event,
        source: { ...event.source, outboxId: 9007199254740993n },
    });
    expect(
        WorkflowResultSchema.safeParse({ ...event, version: "0.1.0" }).success,
    ).toBe(false);
    const graph = { ...base, intentOutboxId: id, status: "FAILURE" };
    expect(GraphOperationResultSchema.safeParse(graph).success).toBe(false);
    expect(
        GraphOperationResultSchema.parse({
            ...graph,
            error: { code: "E", message: "failure" },
        }).intentOutboxId,
    ).toBe(9007199254740993n);
});
test.each(
    [
        ["data", "{}"],
        ["payload", "{"],
        ["payload", "{}", "unexpected", "1"],
    ].map((fieldList) => ({ fieldList })),
)("malformed wire message %# includes its stream id", ({ fieldList }) => {
    expect(() => decodeStreamMessage(["3-0", fieldList])).toThrow("3-0");
});
