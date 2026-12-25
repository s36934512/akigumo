import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { beforeAll, expect, test } from "vitest";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { TMP_TUS } from "#app/infrastructure/storage/paths.js";
import { archiveUploadIntentRouter } from "#app/modules/archive/archive-upload/intent/intent.handler.js";
import { ResponseSchema } from "#app/modules/archive/archive-upload/intent/intent.schema.js";
import { startPlanMaintenance } from "#app/modules/archive/archive-upload/plan/plan.service.js";
import {
    bindTransfer,
    encodePlan,
    loadPlan,
} from "#app/modules/archive/archive-upload/plan/plan.store.js";

import { root } from "../support/archive.js";

beforeAll(async () => {
    await mkdir(TMP_TUS, { recursive: true });
});
function upload(fileList: object[]) {
    return archiveUploadIntentRouter.request("/archive/intent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ parent: root, fileList }),
    });
}
test("upload intent reserves only a plan and no permanent data", async () => {
    const id = randomUUID();
    const response = await upload([
        { id, name: "zero.png", size: 0, metadata: { rank: 1 } },
    ]);
    expect(response.status).toBe(200);
    const { workflowId } = ResponseSchema.parse(await response.json());
    expect(await prisma.file.count()).toBe(0);
    expect(await prisma.archive.count()).toBe(0);
    expect(await prisma.workflowState.findMany()).toMatchObject([
        {
            id: workflowId,
            status: "PREPARING",
            data: { uploadList: [{ token: id, done: false }] },
        },
    ]);
    expect(await prisma.outbox.count()).toBe(0);
    expect(await prisma.searchSyncOutbox.count()).toBe(0);
});
test("negative file size is rejected before reserving storage", async () => {
    expect(
        (await upload([{ id: randomUUID(), name: "bad", size: -1 }])).status,
    ).toBe(400);
    expect(await prisma.file.count()).toBe(0);
    expect(await prisma.workflowState.count()).toBe(0);
});

test("startup reclaims expired incomplete uploads but leaves executing plans intact", async () => {
    const fileList = [];
    for (const status of ["PREPARING", "EXECUTING"]) {
        const token = randomUUID();
        const { planId } = ResponseSchema.parse(
            await (
                await upload([{ id: token, name: "partial.txt", size: 100 }])
            ).json(),
        );
        const uploadId = randomUUID();
        await bindTransfer(planId, token, uploadId, 100, false);
        const file = path.join(TMP_TUS, uploadId);
        await writeFile(file, "partial");
        await writeFile(file + ".json", "{}");
        const row = await loadPlan(planId);
        await prisma.workflowState.update({
            where: { id: planId },
            data: { status, data: encodePlan({ ...row.data, expiresAt: 1 }) },
        });
        fileList.push({ file, planId });
    }
    const stop = startPlanMaintenance();
    await stop();
    const [expired, executing] = fileList;
    expect((await loadPlan(expired.planId)).status).toBe("EXPIRED");
    expect(existsSync(expired.file)).toBe(false);
    expect(existsSync(expired.file + ".json")).toBe(false);
    expect((await loadPlan(executing.planId)).status).toBe("EXECUTING");
    expect(existsSync(executing.file)).toBe(true);
    expect(existsSync(executing.file + ".json")).toBe(true);
});
