import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";
import { backfillArchiveCover } from "#app/maintenance/backfill-archive-cover.js";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { getArchiveCover } from "#app/modules/archive/archive-cover/archive-cover.service.js";

test("covers are independent of descendants, placement and filesystem access", async () => {
    const [owner, child, a, b, f, g, h] = Array.from({ length: 7 }, () =>
        randomUUID(),
    );
    await driver.executeQuery(
        `
    CREATE (o:Archive:Collection {id:$owner})-[:CONTAINS {position:"a"}]->(w:Archive:Work {id:$child})
    CREATE (w)-[:CONTAINS {position:"a"}]->(a:Archive:FileContainer {id:$a})
    CREATE (w)-[:CONTAINS {position:"b"}]->(b:Archive:FileContainer {id:$b})
    CREATE (w)-[:COVER {position:0}]->(b),(w)-[:COVER {position:1}]->(a)
    CREATE (a)-[:CONTAINS]->(:File {id:$f}), (b)-[:CONTAINS]->(g:File {id:$g}),
        (b)-[:CONTAINS]->(h:File {id:$h}),(b)-[:DISPLAY_AS]->(h)
    `,
        { owner, child, a, b, f, g, h },
    );
    await prisma.file.createMany({
        data: [f, g, h].map((id) => ({
            id,
            physicalPath: import.meta.filename,
            mimeType: "image/png",
        })),
    });
    const read = async () =>
        (await getArchiveCover(owner)).coverList.map((item) => item.fileId);
    assert.deepEqual(await read(), []);
    assert.deepEqual(
        (await getArchiveCover(owner, true)).candidateList?.map(
            (item) => item.fileId,
        ),
        [f, h],
    );
    await driver.executeQuery(
        "MATCH (o {id:$owner}), (b {id:$b}) CREATE (o)-[:COVER {position:0}]->(b)",
        { owner, b },
    );
    assert.deepEqual(await read(), [h]);
    await driver.executeQuery("MATCH (w {id:$child})-[r:COVER]->() DELETE r", {
        child,
    });
    await driver.executeQuery(
        "MATCH ()-[r:CONTAINS]->({id:$b}) SET r.deletedAt=datetime(), r.position='0'",
        { b },
    );
    await prisma.file.update({
        where: { id: h },
        data: { physicalPath: "/missing" },
    });
    assert.deepEqual(await read(), [h]);
    await prisma.file.update({
        where: { id: h },
        data: { deletedAt: new Date() },
    });
    assert.deepEqual(await read(), [g]);
    await driver.executeQuery(
        "MATCH (b:FileContainer {id:$b}) DETACH DELETE b",
        { b },
    );
    assert.deepEqual(await read(), []);
});

test("backfill previews, preserves existing groups and skips cleared archives on rerun", async () => {
    const [owner, child, container, file] = Array.from({ length: 4 }, () =>
        randomUUID(),
    );
    await driver.executeQuery(
        `
        CREATE (o:Archive:Series {id:$owner})-[:CONTAINS]->(w:Archive:Work {id:$child})
        CREATE (w)-[:CONTAINS]->(c:Archive:FileContainer {id:$container})-[:CONTAINS]->(:File {id:$file})
        CREATE (w)-[:COVER {position:0}]->(c)
    `,
        { owner, child, container, file },
    );
    await prisma.file.create({
        data: {
            id: file,
            mimeType: "image/png",
            physicalPath: import.meta.filename,
        },
    });
    assert.deepEqual(await backfillArchiveCover(), {
        initialized: 1,
        preserved: 1,
    });
    assert.deepEqual((await getArchiveCover(owner)).coverList, []);
    await backfillArchiveCover(true);
    for (const id of [owner, child]) {
        assert.deepEqual(
            (await getArchiveCover(id)).coverList.map((i) => i.fileId),
            [file],
        );
    }
    await driver.executeQuery(
        "MATCH (:Archive {id:$owner})-[r:COVER]->() DELETE r",
        { owner },
    );
    assert.deepEqual(await backfillArchiveCover(true), {
        initialized: 0,
        preserved: 0,
    });
    assert.deepEqual((await getArchiveCover(owner)).coverList, []);
});
