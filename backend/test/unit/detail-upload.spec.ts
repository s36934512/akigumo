import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { createActor } from "xstate";
import { machine as integration } from "#app/modules/archive/archive-integration/workflow/archive-integration.machine.js";
import { RequestSchema } from "#app/modules/archive/archive-upload/intent/intent.schema.js";
import { machine as upload } from "#app/modules/archive/archive-upload/workflow/archive-upload.machine.js";

vi.mock("#app/infrastructure/sse/index.js", () => ({
    sseEventPublisher: { publish: vi.fn() },
}));
const parent = { type: "ARCHIVE", archiveId: randomUUID() } as const;
const fileId = randomUUID();
const fileList = [{ id: fileId, name: "test.zip", size: 32 }];
test("rejects ambiguous, duplicate and incompatible extraction requests", () => {
    const batch = { parent, operation: "APPEND_FILES", fileList };
    for (const input of [
        batch,
        {
            ...batch,
            compression: "EXTRACT",
            fileList: [{ ...fileList[0], name: "test.7z" }],
        },
        { ...batch, compression: "KEEP", fileList: [...fileList, ...fileList] },
        { ...batch, operation: "NEW_VERSION", compression: "EXTRACT" },
    ])
        expect(RequestSchema.safeParse(input).success).toBe(false);
});
test("failed transfer creates no graph command", () => {
    const actor = createActor(upload).start();
    actor.send({
        type: "ARCHIVE_UPLOAD_INTENT_SUCCEEDED",
        data: {
            parent,
            target: { archiveId: parent.archiveId, operation: "NEW_VERSION" },
            fileIdList: [fileId],
        },
    });
    expect(actor.getSnapshot().context.nextIntent).toBeNull();
    actor.send({
        type: "ARCHIVE_UPLOAD_FINISHED_FAILED",
        error: { code: "IO", message: "failed" },
    });
    expect(actor.getSnapshot().value).toBe("FAILED");
    expect(actor.getSnapshot().context.nextIntent).toBeNull();
});
test("extract targets the original work and nested archives stop at depth zero", () => {
    const actor = createActor(integration).start();
    const target = {
        archiveId: parent.archiveId,
        operation: "APPEND_FILES",
        compression: "EXTRACT",
    } as const;
    actor.send({
        type: "ARCHIVE_INTEGRATION_SUCCEEDED",
        data: {
            target,
            fileId,
            remainingUncompressDepth: 1,
            strategy: { shouldTranscode: false, shouldUncompress: true },
        },
    });
    expect(actor.getSnapshot().value).toBe("UNCOMPRESSING");
    const child = randomUUID();
    actor.send({
        type: "ARCHIVE_UNCOMPRESS_SUCCEEDED",
        data: { extractedFileIdList: [child] },
    });
    expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: {
            taskName: "archive-uncompress",
            payload: { target, derivedFileIdList: [child] },
        },
    });
    actor.send({ type: "GRAPH_OPERATION_RESULT_SUCCEEDED", data: {} });
    expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: { fileIdList: [child], remainingUncompressDepth: 0 },
    });
});

test("replaying a completion while dispatching does not schedule the same file twice", () => {
    const actor = createActor(upload).start();
    const second = randomUUID();
    actor.send({
        type: "ARCHIVE_UPLOAD_INTENT_SUCCEEDED",
        data: {
            parent,
            target: { archiveId: parent.archiveId, operation: "APPEND_FILES" },
            fileIdList: [fileId, second],
        },
    });
    const finish = (id: string) =>
        actor.send({
            type: "ARCHIVE_UPLOAD_FINISHED_SUCCEEDED",
            data: { fileId: id },
        });
    finish(fileId);
    expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: { fileIdList: [fileId] },
    });
    finish(fileId);
    finish(second);
    expect(actor.getSnapshot().context.nextIntent).toBeNull();
    actor.send({
        type: "ARCHIVE_DISPATCH_SUCCEEDED",
        data: { fileIdList: [fileId] },
    });
    expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: { fileIdList: [second] },
    });
});
