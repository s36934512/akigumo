import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, unlink } from "node:fs/promises";
import sharp from "sharp";
import { v5 } from "uuid";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { TMP_TUS } from "#app/infrastructure/storage/paths.js";
import { PlanResponse } from "#app/modules/archive/archive-upload/plan/plan.schema.js";
import {
    loadPlan,
    planDir,
    stagedPath,
} from "#app/modules/archive/archive-upload/plan/plan.store.js";
import {
    archiveParent,
    seedArchive,
    seedPlacement,
} from "../support/archive.js";
import { useBackend } from "../support/http.js";

const { send, get, submit } = useBackend();

function command(planId: string, command: string, selectedIdList?: string[]) {
    return send("/archive/upload-plan", { planId, command, selectedIdList });
}
async function waitForPlan(planId: string, status: string) {
    const read = async () =>
        PlanResponse.parse(await (await command(planId, "READ")).json());
    await expect
        .poll(
            async () => {
                const plan = await read();
                if (plan.status === "FAILED" && status !== "FAILED")
                    console.log(plan.error);
                return plan.status;
            },
            { timeout: 20000, interval: 300 },
        )
        .toBe(status);
    return read();
}
async function prepare(
    archiveId: string,
    operation: string,
    name = "same.txt",
    compression?: string,
) {
    await mkdir(TMP_TUS, { recursive: true });
    const token = randomUUID();
    const before = await prisma.file.count();
    const archiveCount = await prisma.archive.count();
    const data = name.endsWith(".zip")
        ? execFileSync("python3", [
              "-c",
              `
import io, zipfile, sys
data=io.BytesIO()
with zipfile.ZipFile(data,"w") as archive:
    archive.writestr("b.txt","second")
    if sys.argv[2]:
        import base64
        archive.writestr("cover.png",base64.b64decode(sys.argv[2]))
    archive.writestr(sys.argv[1],"first")
sys.stdout.buffer.write(data.getvalue())
`,
              name === "unsafe.zip" ? "../escape.txt" : "sub/a.txt",
              name === "mixed.zip"
                  ? (
                        await sharp({
                            create: {
                                width: 4,
                                height: 4,
                                channels: 3,
                                background: "red",
                            },
                        })
                            .png()
                            .toBuffer()
                    ).toString("base64")
                  : "",
          ])
        : name.endsWith(".png")
          ? await sharp({
                create: { width: 4, height: 4, channels: 3, background: "red" },
            })
                .png()
                .toBuffer()
          : Buffer.from("test content");
    const response = await send("/archive/intent", {
        parent: archiveId ? archiveParent(archiveId) : { type: "ROOT" },
        operation: operation || undefined,
        compression,
        fileList: [{ id: token, name, size: data.length }],
    });
    expect(response.status).toBe(200);
    const { planId } = (await response.json()) as { planId: string };
    const transfer = await fetch(new URL("/api/v1/tus/files", response.url), {
        method: "POST",
        headers: {
            "Tus-Resumable": "1.0.0",
            "Upload-Length": String(data.length),
            "Upload-Metadata":
                "fileId " +
                Buffer.from(token).toString("base64") +
                ",planId " +
                Buffer.from(planId).toString("base64"),
            "Content-Type": "application/offset+octet-stream",
        },
        body: new Uint8Array(data),
    });
    expect(transfer.status).toBe(201);
    const plan = await waitForPlan(
        planId,
        name === "unsafe.zip" ? "FAILED" : "READY",
    );
    expect(await prisma.file.count()).toBe(before);
    expect(await prisma.archive.count()).toBe(archiveCount);
    return { plan, data };
}
async function upload(
    archiveId: string,
    operation: string,
    name = "same.txt",
    compression?: string,
) {
    const { plan, data } = await prepare(
        archiveId,
        operation,
        name,
        compression,
    );
    if (name === "unsafe.zip") return "";
    const id = plan.itemList[0].id;
    if (operation === "IMPORT_WORK")
        expect(plan.itemList[0].action).toBe("CREATE_WORK");
    if (operation === "NEW_VERSION")
        expect(plan.current?.checksum).toBeTruthy();
    if (compression === "KEEP") expect(plan.itemList).toHaveLength(1);
    if (compression === "EXTRACT")
        expect(plan.itemList.map((item) => item.path)).toContain(
            "book.zip/sub/a.txt",
        );
    const selected = plan.itemList
        .filter((item) => !item.sourceOnly)
        .map((item) => item.id);
    const response = await command(plan.planId, "CONFIRM", selected);
    expect(response.status).toBe(200);
    const completed = await waitForPlan(plan.planId, "COMPLETED");
    expect(completed.itemList.find((item) => item.id === id)?.result).toBe(
        "SUCCESS",
    );
    expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200);
    expect(Buffer.from(await (await get("/raw/" + id)).arrayBuffer())).toEqual(
        data,
    );
    if (operation !== "NEW_VERSION")
        expect(
            await prisma.archive.findUniqueOrThrow({ where: { id } }),
        ).toMatchObject({ id, type: "FILE_CONTAINER", metadata: null });
    return id;
}
test.each(["COLLECTION", "SERIES"] as const)(
    "imports a work in %s through Tus",
    async (type) => {
        const parent = await seedArchive("parent", type);
        await seedPlacement(null, parent, "a0");
        const id = await upload(parent, "IMPORT_WORK");
        const { records } = await driver.executeQuery(
            "MATCH (:Archive {id:$parent})-[:CONTAINS]->(w:Work)-[:CONTAINS]->(:FileContainer {id:$id})-[:DISPLAY_AS]->(:File {id:$id}) RETURN w.id",
            { parent, id },
        );
        expect(records).toHaveLength(1);
        expect(await prisma.archive.count({ where: { type: "WORK" } })).toBe(1);
    },
);
test("append, same name, keep and version preserve originals", async () => {
    const work = await seedArchive("work");
    await seedPlacement(null, work, "a0");
    const a = await upload(work, "APPEND_FILES");
    const b = await upload(work, "APPEND_FILES");
    const zip = await upload(work, "APPEND_FILES", "keep.zip", "KEEP");
    const next = await upload(a, "NEW_VERSION", "version.zip");
    const { records } = await driver.executeQuery(
        "MATCH (:Work {id:$work})-[r:CONTAINS]->(f:FileContainer) RETURN f.id AS id ORDER BY r.position",
        { work },
    );
    expect(records.map((r) => r.get("id"))).toEqual([a, b, zip]);
    expect(await prisma.archive.count()).toBe(4);
    const detail = await send("/archive/id", { archiveId: a });
    expect(await detail.json()).toMatchObject([
        {
            currentFileId: next,
            versionList: [
                { fileId: next, current: true },
                { fileId: a, current: false },
            ],
        },
    ]);
    expect(await (await get("/raw/" + a)).text()).toBe("test content");
}, 100000);
test("invalid operations and multiple versions leave no reservations", async () => {
    const parent = await seedArchive("file", "FILE_CONTAINER");
    await seedPlacement(null, parent, "a0");
    const fileList = [1, 2].map(() => ({
        id: randomUUID(),
        name: "file",
        size: 5,
    }));
    for (const operation of ["NEW_VERSION", "APPEND_FILES", "IMPORT_WORK"]) {
        expect(
            (
                await send("/archive/intent", {
                    parent: archiveParent(parent),
                    operation,
                    fileList,
                })
            ).status,
        ).toBe(400);
    }
    expect(await prisma.file.count()).toBe(0);
});

test("extract appends sorted files to the work, rejects traversal and keeps the source outside the list", async () => {
    const work = await seedArchive("work");
    await seedPlacement(null, work, "a0");
    const source = await upload(work, "APPEND_FILES", "book.zip", "EXTRACT");
    await upload(work, "APPEND_FILES", "unsafe.zip", "EXTRACT");
    const { records } = await driver.executeQuery(
        `
 MATCH (w:Work {id:$work})-[:SOURCE_OF]->(:FileContainer {id:$source}),
 (w)-[r:CONTAINS]->(child:FileContainer)-[:DISPLAY_AS]->(f:File)
 RETURN f.id AS id ORDER BY r.position`,
        { work, source },
    );
    expect(
        await Promise.all(
            records.map(async (record) =>
                (await get("/raw/" + record.get("id"))).text(),
            ),
        ),
    ).toEqual(["first", "second"]);
    expect(await prisma.archive.count({ where: { type: "WORK" } })).toBe(1);
});

test("compressed imports create one work with a source and extracted containers", async () => {
    const parent = await seedArchive("Series", "SERIES");
    await seedPlacement(null, parent, "a0");
    const source = await upload(parent, "IMPORT_WORK", "book.zip");
    const { records } = await driver.executeQuery(
        `
 MATCH (:Series {id:$parent})-[:CONTAINS]->(w:Work)-[:SOURCE_OF]->(:FileContainer {id:$source}),
 (w)-[:CONTAINS]->(child:FileContainer)
 RETURN child.id`,
        { parent, source },
    );
    expect(records).toHaveLength(2);
    expect(await prisma.archive.count({ where: { type: "WORK" } })).toBe(1);
});

test("image versions expose one original per upload and a single current WebP preview", async () => {
    const work = await seedArchive("Work");
    await seedPlacement(null, work, "a0");
    const first = await upload(work, "APPEND_FILES", "image.png");
    expect(
        await (await send("/archive/cover", { archiveId: work })).json(),
    ).toMatchObject({ coverList: [{ containerId: first }] });
    const second = await upload(first, "NEW_VERSION", "image.png");
    const { records } = await driver.executeQuery(
        `
 MATCH (a:FileContainer {id:$first})-[:DISPLAY_AS]->(current:File),
 (:File {id:$first})-[:DERIVED]->(:File)-[:NEXT]->(:File {id:$second})-[:DERIVED]->(current)
 RETURN current.id AS id`,
        { first, second },
    );
    expect(records).toHaveLength(1);
    const detail = await send("/archive/id", { archiveId: first });
    expect(await detail.json()).toMatchObject([
        {
            currentFileId: records[0]?.get("id"),
            versionList: [
                { fileId: second, current: true },
                { fileId: first, current: false },
            ],
        },
    ]);
});

test("skip, re-order, conflict hints, cancellation and expiry", async () => {
    const work = await seedArchive("work");
    await seedPlacement(null, work, "a0");
    await upload(work, "APPEND_FILES");
    const { plan: duplicate } = await prepare(work, "APPEND_FILES");
    expect(duplicate.itemList[0]).toMatchObject({
        sameName: true,
        sameContent: true,
    });
    expect((await command(duplicate.planId, "CANCEL")).status).toBe(200);
    expect(existsSync(planDir(duplicate.planId))).toBe(false);
    const { plan } = await prepare(work, "APPEND_FILES", "book.zip", "EXTRACT");
    const [, a, b] = plan.itemList;
    expect((await command(plan.planId, "CONFIRM", [randomUUID()])).status).toBe(
        400,
    );
    expect((await command(plan.planId, "CONFIRM", [b.id, a.id])).status).toBe(
        200,
    );
    await waitForPlan(plan.planId, "COMPLETED");
    const { records } = await driver.executeQuery(
        "MATCH (:Work {id:$work})-[r:CONTAINS]->(a:Archive) RETURN a.id AS id ORDER BY r.position",
        { work },
    );
    expect(records.map((r) => r.get("id")).slice(1)).toEqual([b.id, a.id]);
    const { plan: skip } = await prepare(
        work,
        "APPEND_FILES",
        "next.zip",
        "EXTRACT",
    );
    expect(
        (await command(skip.planId, "CONFIRM", [skip.itemList[1].id])).status,
    ).toBe(200);
    await waitForPlan(skip.planId, "COMPLETED");
    expect(
        await prisma.archive.findUnique({ where: { id: skip.itemList[2].id } }),
    ).toBeNull();
    const { plan: expired } = await prepare(work, "APPEND_FILES");
    const row = await loadPlan(expired.planId);
    await prisma.workflowState.update({
        where: { id: expired.planId },
        data: {
            data: JSON.parse(JSON.stringify({ ...row.data, expiresAt: 1 })),
        },
    });
    expect(
        (await command(expired.planId, "CONFIRM", [expired.itemList[0].id]))
            .status,
    ).toBe(409);
    expect((await loadPlan(expired.planId)).status).toBe("EXPIRED");
}, 100000);
test("rejects stale target and stale version before registering", async () => {
    const work = await seedArchive("work");
    await seedPlacement(null, work, "a0");
    const first = await upload(work, "APPEND_FILES");
    for (const [id, operation] of [
        [first, "NEW_VERSION"],
        [work, "APPEND_FILES"],
    ]) {
        const { plan } = await prepare(id, operation);
        await upload(id, operation);
        const count = await prisma.file.count();
        expect(
            (await command(plan.planId, "CONFIRM", [plan.itemList[0].id]))
                .status,
        ).toBe(409);
        expect(await prisma.file.count()).toBe(count);
    }
}, 100000);

test("parallel confirmations at root register one container", async () => {
    const { plan } = await prepare("", "");
    const id = plan.itemList[0].id;
    const resultList = await Promise.all([
        command(plan.planId, "CONFIRM", [id]),
        command(plan.planId, "CONFIRM", [id]),
    ]);
    expect(resultList.map((r) => r.status)).toEqual([200, 200]);
    await waitForPlan(plan.planId, "COMPLETED");
    expect(await prisma.archive.count()).toBe(1);
    const { records } = await driver.executeQuery(
        "MATCH (:Root)-[:CONTAINS]->(:FileContainer {id:$id}) RETURN 1",
        { id },
    );
    expect(records).toHaveLength(1);
});
test("partial failure preserves successful containers and retries only the failed image", async () => {
    const work = await seedArchive("work");
    await seedPlacement(null, work, "a0");
    const { plan } = await prepare(
        work,
        "APPEND_FILES",
        "mixed.zip",
        "EXTRACT",
    );
    const image = plan.itemList.find((i) => i.name === "cover.png")!;
    const id = v5("webp", image.id);
    await prisma.file.create({ data: { id, systemName: "blocked" } });
    const selected = plan.itemList
        .filter((i) => !i.sourceOnly)
        .map((i) => i.id);
    expect((await command(plan.planId, "CONFIRM", selected)).status).toBe(200);
    const failed = await waitForPlan(plan.planId, "FAILED");
    expect(
        failed.itemList.filter((i) => i.result === "FAILED").map((i) => i.id),
    ).toEqual([image.id]);
    expect(failed.itemList.filter((i) => i.result === "SUCCESS")).toHaveLength(
        3,
    );
    const count = await prisma.archive.count();
    await prisma.file.delete({ where: { id } });
    expect((await command(plan.planId, "RETRY")).status).toBe(200);
    await waitForPlan(plan.planId, "COMPLETED");
    expect(await prisma.archive.count()).toBe(count);
    const { records } = await driver.executeQuery(
        "MATCH (:Work {id:$work})-[:CONTAINS]->(a:Archive)-[:DISPLAY_AS]->(f:File) RETURN f.id AS id",
        { work },
    );
    expect(records).toHaveLength(3);
    expect(records.map((r) => r.get("id"))).toContain(id);
}, 60000);

test("rejects missing staged data and cancels without registering an archive", async () => {
    const { plan } = await prepare("", "");
    const id = plan.itemList[0].id;
    await unlink(stagedPath(plan.planId, id));
    expect((await command(plan.planId, "CONFIRM", [id])).status).toBe(409);
    await command(plan.planId, "CANCEL");
    expect(await prisma.file.count()).toBe(0);
    expect(await prisma.archive.count()).toBe(0);
    expect(existsSync(planDir(plan.planId))).toBe(false);
});

test("import snapshots the image and later uploads respect edited and cleared covers", async () => {
    const parent = await seedArchive("series", "SERIES");
    await seedPlacement(null, parent, "a0");
    const first = await upload(parent, "IMPORT_WORK", "first.png");
    const work = await prisma.archive.findFirstOrThrow({
        where: { type: "WORK" },
    });
    const read = async (archiveId: string) =>
        (await send("/archive/cover", { archiveId })).json();
    const update = async (orderedContainerIdList: string[]) => {
        expect(
            (
                await submit("/archive/cover/update", {
                    archiveId: work.id,
                    orderedContainerIdList,
                })
            ).status,
        ).toBe("SUCCESS");
    };
    expect(await read(work.id)).toMatchObject({
        coverList: [{ containerId: first }],
    });
    const second = await upload(work.id, "APPEND_FILES", "second.png");
    expect(await read(work.id)).toMatchObject({
        coverList: [{ containerId: first }],
    });
    await update([second]);
    await upload(work.id, "APPEND_FILES", "third.png");
    expect(await read(work.id)).toMatchObject({
        coverList: [{ containerId: second }],
    });
    await update([]);
    await upload(work.id, "APPEND_FILES", "fourth.png");
    expect(await read(work.id)).toMatchObject({ coverList: [] });
    expect(await read(parent)).toMatchObject({
        coverList: [{ containerId: first }],
    });
});
