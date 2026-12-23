import { randomUUID } from "node:crypto";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test as base, expect } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

import { seedArchive, seedPlacement } from "../support/archive.js";
import { useBackend } from "../support/http.js";

const { get, send } = useBackend();
const test = base.extend<{ fileId: string }>({
    // biome-ignore lint/correctness/noEmptyPattern: Vitest reads fixture dependencies from the destructured parameter.
    fileId: async ({}, use) => {
        const dir = await mkdtemp(join(tmpdir(), "ak-file-"));
        try {
            const physicalPath = join(dir, "original");
            await writeFile(physicalPath, "abcdef");
            await utimes(physicalPath, 1700000000, 1700000000);
            const { id } = await prisma.file.create({
                data: {
                    physicalPath,
                    mimeType: "text/plain",
                    originalName: "秋.txt",
                },
            });
            await use(id);
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    },
});
test("reports only the DISPLAY_AS format and preserves video range headers", async ({
    fileId,
}) => {
    const parentId = await seedArchive("work");
    const archiveId = await seedArchive("clip", "FILE_CONTAINER");
    await seedPlacement(null, parentId, "a0");
    await seedPlacement(parentId, archiveId, "a0");
    const currentFileFormat = { mimeType: "video/mp4", extensionCode: "mp4" };
    await prisma.file.update({
        where: { id: fileId },
        data: currentFileFormat,
    });
    await driver.executeQuery(
        `MATCH (a:Archive {id:$archiveId})
         CREATE (a)-[:CONTAINS]->(f:File {id:$fileId}), (a)-[:DISPLAY_AS]->(f)`,
        { archiveId, fileId },
    );
    const expected = { currentFileId: fileId, currentFileFormat };
    const detail = await send("/archive/id", { archiveId });
    expect(await detail.json()).toMatchObject([expected]);
    const query = { type: "LIST_ARCHIVE", scope: { type: "PARENT", parentId } };
    const list = await send("/archive/query", {
        query: { ...query, include: { currentFile: true } },
    });
    expect(await list.json()).toMatchObject({
        data: { archiveList: [expected] },
    });
    const omitted = await send("/archive/query", { query });
    expect(await omitted.json()).not.toHaveProperty(
        "data.archiveList.0.currentFileFormat",
    );
    const response = await get(`/raw/${fileId}`, { Range: "bytes=0-1" });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-type")).toBe("video/mp4");
    expect(response.headers.get("content-range")).toBe("bytes 0-1/6");
    expect(await response.text()).toBe("ab");
});

test.for([
    ["bytes=1-3", "bcd", "1-3"],
    ["bytes=-2", "ef", "4-5"],
    ["bytes=4-", "ef", "4-5"],
    ["bytes=5-99", "f", "5-5"],
])(
    "serves %s with exact content and range headers",
    async ([range, body, bounds], { fileId }) => {
        const response = await get("/raw/" + fileId, { Range: range });
        expect(response.status).toBe(206);
        expect(response.headers.get("content-type")).toBe("text/plain");
        expect(response.headers.get("content-range")).toBe(
            "bytes " + bounds + "/6",
        );
        expect(response.headers.get("content-length")).toBe(
            String(body.length),
        );
        expect(response.headers.get("accept-ranges")).toBe("bytes");
        expect(await response.text()).toBe(body);
    },
);
test("unsatisfiable range returns 416 with size and no content", async ({
    fileId,
}) => {
    const response = await get("/raw/" + fileId, { Range: "bytes=6-" });
    expect(response.status).toBe(416);
    expect(response.headers.get("content-range")).toBe("bytes */6");
    expect(await response.text()).toBe("");
});
test("stale If-Range returns full file, a matching date resumes download", async ({
    fileId,
}) => {
    const response = await get("/download/" + fileId, {
        Range: "bytes=2-",
        "If-Range": new Date(0).toUTCString(),
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("abcdef");
    const resumed = await get("/download/" + fileId, {
        Range: "bytes=2-",
        "If-Range": response.headers.get("last-modified")!,
    });
    expect(resumed.status).toBe(206);
    expect(await resumed.text()).toBe("cdef");
});
test("download follows DERIVED to original while raw reads the derived file", async ({
    fileId,
}) => {
    const derived = await prisma.file.create({
        data: { physicalPath: import.meta.filename },
    });
    await driver.executeQuery(
        "CREATE (:File {id:$fileId})-[:DERIVED]->(:File {id:$id})",
        {
            fileId,
            id: derived.id,
        },
    );
    const raw = await get("/raw/" + derived.id);
    expect(raw.status).toBe(200);
    expect(raw.headers.get("content-type")).toBe("application/octet-stream");
    expect(await raw.text()).toContain("download follows DERIVED");
    const response = await get("/download/" + derived.id);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe(
        `attachment; filename="_.txt"; filename*=UTF-8''%E7%A7%8B.txt`,
    );
    expect(await response.text()).toBe("abcdef");
});
test("empty file supports full transfer but has no satisfiable suffix", async ({
    fileId,
}) => {
    const file = await prisma.file.findUniqueOrThrow({ where: { id: fileId } });
    await writeFile(file.physicalPath!, "");
    const response = await get("/raw/" + fileId);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    const suffix = await get("/raw/" + fileId, { Range: "bytes=-1" });
    expect(suffix.status).toBe(416);
    expect(suffix.headers.get("content-range")).toBe("bytes */0");
});
test("missing physical file returns the documented error", async () => {
    const { id } = await prisma.file.create({
        data: { physicalPath: "/missing/" + randomUUID() },
    });
    const response = await get("/raw/" + id);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "File not accessible" });
});
test.each(["raw", "download"])(
    "unknown file id on %s returns JSON 404",
    async (path) => {
        const response = await get("/" + path + "/" + randomUUID());
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({ error: "File not accessible" });
    },
);
