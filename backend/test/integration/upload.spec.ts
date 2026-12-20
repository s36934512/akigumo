import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { beforeAll, expect, test } from "vitest";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { TMP_TUS } from "#app/infrastructure/storage/paths.js";
import { handleArchiveIntent } from "#app/modules/archive/archive-upload/api/handler.js";
import { ResponseSchema } from "#app/modules/archive/archive-upload/api/schema.js";

import { root } from "../support/archive.js";

beforeAll(async () => {
    await mkdir(TMP_TUS, { recursive: true });
});
function upload(fileList: object[]) {
    return handleArchiveIntent.request("/archive/intent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ parent: root, fileList }),
    });
}
test("upload intent creates a file, processing container and workflow atomically", async () => {
    const id = randomUUID();
    const response = await upload([
        { id, name: "zero.png", size: 0, metadata: { rank: 1 } },
    ]);
    expect(response.status).toBe(200);
    const { workflowId } = ResponseSchema.parse(await response.json());
    expect(await prisma.file.findMany()).toMatchObject([
        {
            id,
            isOriginal: true,
            createdByWorkflowId: workflowId,
            originalName: "zero.png",
            size: 0n,
            metadata: { rank: 1 },
        },
    ]);
    expect(await prisma.archive.findMany()).toMatchObject([
        { id, type: "FILE_CONTAINER", status: "PROCESSING" },
    ]);
    expect(await prisma.workflowState.findMany()).toMatchObject([
        { id: workflowId, status: "INIT" },
    ]);
    expect(await prisma.outbox.findMany()).toMatchObject([
        {
            workflowId,
            operation: "ARCHIVE_UPLOAD_INTENT",
            payload: { parent: root, fileIdList: [id] },
        },
    ]);
    expect(await prisma.searchSyncOutbox.findMany()).toMatchObject([
        { entityId: id, operation: "UPSERT" },
    ]);
});
test("negative file size is rejected before reserving storage", async () => {
    expect(
        (await upload([{ id: randomUUID(), name: "bad", size: -1 }])).status,
    ).toBe(400);
    expect(await prisma.file.count()).toBe(0);
    expect(await prisma.workflowState.count()).toBe(0);
});
