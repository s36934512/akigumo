import { HTTPException } from "hono/http-exception";
import type { Prisma } from "#app/generated/prisma/client.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { UploadTarget } from "../../schema/upload.js";

export async function validateUploadTarget(
    target: UploadTarget,
    db: Prisma.TransactionClient = prisma,
) {
    const archive = await db.archive.findUnique({
        where: { id: target.archiveId },
    });
    const allowedTypeList = {
        IMPORT_WORK: ["COLLECTION", "SERIES"],
        APPEND_FILES: ["WORK"],
        NEW_VERSION: ["FILE_CONTAINER"],
    }[target.operation];
    if (
        !archive ||
        archive.deletedAt ||
        ["LOCKED", "DELETED", "FAILED"].includes(archive.status) ||
        !allowedTypeList.includes(archive.type)
    ) {
        throw new HTTPException(400, {
            message: "上傳目標不存在、不可用或類型不符",
        });
    }
    const result = await driver.executeQuery(
        `
        MATCH (p)-[r:CONTAINS]->(a:Archive {id:$id})
        WHERE r.deletedAt IS NULL AND (p:Archive OR (p:Root AND p.singletonKey='ROOT'))
        RETURN a.id LIMIT 1`,
        { id: archive.id },
        { database: "neo4j" },
    );
    if (!result.records.length)
        throw new HTTPException(400, { message: "上傳目標已移除" });
    return archive;
}
