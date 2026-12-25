import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { getArchiveCover } from "#app/modules/archive/archive-cover/archive-cover.service.js";

test("nested covers follow DISPLAY_AS and ignore deleted placements", async () => {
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
    const missing = async (id: string) =>
        prisma.file.update({
            where: { id },
            data: { physicalPath: "/missing/" + id },
        });
    const read = async () =>
        (await getArchiveCover(owner)).coverList.map((item) => item.fileId);
    assert.deepEqual(await read(), [h, f]);
    await missing(h);
    assert.deepEqual(await read(), [g, f]);
    await missing(g);
    assert.deepEqual(await read(), [f]);
    await prisma.file.updateMany({
        where: { id: { in: [h, g] } },
        data: { physicalPath: import.meta.filename },
    });
    await prisma.file.update({
        where: { id: h },
        data: { deletedAt: new Date() },
    });
    assert.deepEqual(await read(), [g, f]);
    await prisma.file.update({
        where: { id: h },
        data: { deletedAt: null, mimeType: "text/plain" },
    });
    assert.deepEqual(await read(), [g, f]);
    await prisma.file.update({
        where: { id: h },
        data: { mimeType: "image/png" },
    });
    await driver.executeQuery(
        "MATCH (b {id:$b})-[d:DISPLAY_AS]->(), (g:File {id:$g}) DELETE d CREATE (b)-[:DISPLAY_AS]->(g)",
        { b, g },
    );
    assert.deepEqual(await read(), [g, f]);
    await driver.executeQuery(
        "MATCH ()-[r:CONTAINS]->({id:$b}) SET r.deletedAt=datetime()",
        { b },
    );
    assert.deepEqual(await read(), [f]);
    await driver.executeQuery(
        "MATCH ()-[r:CONTAINS]->({id:$b}) REMOVE r.deletedAt",
        { b },
    );
    assert.deepEqual(await read(), [g, f]);
});
