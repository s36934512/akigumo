import { createHash, randomUUID } from "node:crypto";
import { statfs } from "node:fs/promises";
import path from "node:path";
import fs from "fs-extra";
import { v5 } from "uuid";
import type { Prisma } from "#app/generated/prisma/client.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { isActiveContains, matchRoot } from "#app/modules/graph/cypher/archive.js";
import { basename, TMP_TUS } from "#app/infrastructure/storage/paths.js";
import { analyzeFile } from "../../archive-integration/dispatch/dispatch.file-analysis.js";
import { resolveFileProcessingStrategy } from "../../archive-integration/dispatch/dispatch.strategy.js";
import { extractStagedArchive } from "../../archive-integration/uncompress/uncompress.service.js";
import { validateUploadTarget } from "./plan.target.js";
import { type Item, type Plan, PlanData } from "./plan.schema.js";
import { conflict, type PlanRow, planDir, stagedPath } from "./plan.store.js";

export async function readDependencies(
    plan: Plan,
    db: Prisma.TransactionClient = prisma,
) {
    const target = plan.target;
    const archive = target ? await validateUploadTarget(target, db) : null;
    const { records } = await driver.executeQuery(
        `
 ${target ? "MATCH (a:Archive {id:$id})" : matchRoot("a")}
 RETURN toString(coalesce(a._collectionRevision,1)) AS revision,
 [(a)-[:DISPLAY_AS]->(d:File) | d.id][0] AS displayId,
 COLLECT {
   MATCH (a)-[r:CONTAINS]->(c:Archive:FileContainer)
   WHERE ${isActiveContains("r")}
   WITH c WHERE $work
   RETURN c.id
 } AS childList`,
        {
            id: target?.archiveId ?? null,
            work: target?.operation === "APPEND_FILES",
        },
        { database: "neo4j" },
    );
    const record = records[0];
    if (!record) throw conflict("目標已移除");
    const revision = String(record.get("revision"));
    const displayId: string | null = record.get("displayId");
    const childList: string[] = record.get("childList");
    if (target?.operation === "NEW_VERSION") childList.push(target.archiveId);
    const fileIdList: string[] = [];
    const nameSet = new Set<string>();
    const checksumSet = new Set<string>();
    const digest = createHash("sha256").update(
        JSON.stringify([
            archive?.type,
            archive?.updatedAt,
            revision,
            displayId,
        ]),
    );
    if (childList.length) {
        const { records: originalList } = await driver.executeQuery(
            `
 UNWIND $idList AS id MATCH (c:Archive:FileContainer {id:id})
 OPTIONAL MATCH (c)-[:DISPLAY_AS]->(d:File)
 OPTIONAL MATCH (o:File)-[:DERIVED]->(d)
 WITH c,d,o ORDER BY c.id
 RETURN c.name AS name, coalesce(o.id,d.id,c.id) AS originalId`,
            { idList: childList },
            { database: "neo4j" },
        );
        for (const r of originalList) {
            nameSet.add(r.get("name"));
            fileIdList.push(r.get("originalId"));
        }
    }
    let current: Plan["current"] = null;
    for (let i = 0; i < fileIdList.length; i += 5000) {
        const fileList = await db.file.findMany({
            where: {
                id: { in: fileIdList.slice(i, i + 5000) },
                deletedAt: null,
            },
            orderBy: { id: "asc" },
            select: {
                id: true,
                originalName: true,
                size: true,
                mimeType: true,
                checksum: true,
            },
        });
        for (const f of fileList) {
            const info = {
                id: f.id,
                name: f.originalName ?? "",
                size: Number(f.size ?? 0),
                mimeType: f.mimeType,
                checksum: f.checksum,
            };
            digest.update(JSON.stringify(info));
            nameSet.add(info.name);
            if (f.checksum) checksumSet.add(f.checksum);
            if (target?.operation === "NEW_VERSION") current = info;
        }
    }
    return {
        revision,
        displayId,
        stamp: digest.digest("hex"),
        nameSet,
        checksumSet,
        current,
    };
}

export async function preparePlan(row: PlanRow) {
    const { id, data } = row;
    const dir = planDir(id);
    await fs.emptyDir(dir);
    let remaining = 10 * 1024 ** 3;
    const operation = data.target?.operation;
    const itemList: Item[] = [];
    const metadataMap: Record<string, Prisma.JsonObject> = {};
    async function inspect(
        itemId: string,
        name: string,
        relative: string,
        sourceId: string | null,
        depth: number,
    ) {
        if (itemList.length >= 10000) throw new Error("計畫超過 10,000 個項目");
        const file = stagedPath(id, itemId);
        const analysis = await analyzeFile(file, name);
        if (analysis.metadata) metadataMap[itemId] = analysis.metadata;
        const extension = analysis.extensionCode;
        const archive =
            resolveFileProcessingStrategy(extension).shouldUncompress;
        if (
            archive &&
            operation === "APPEND_FILES" &&
            !data.target?.compression
        )
            throw new Error("偵測到壓縮檔，請重新選擇處理方式");
        const expand = depth > 0 && archive;
        const createWork =
            operation === "IMPORT_WORK"
                ? !sourceId || expand
                : !operation && expand;
        const item: Item = {
            id: itemId,
            name,
            path: relative,
            size: analysis.size,
            mimeType: analysis.mimeType,
            checksum: analysis.checksum,
            extension,
            sourceId,
            action:
                operation === "NEW_VERSION"
                    ? "APPEND_FILE_VERSION"
                    : createWork
                      ? "CREATE_WORK"
                      : "CREATE_FILE_CONTAINER",
            ...(createWork
                ? {
                      workId: v5("work", itemId),
                      workName: basename(name, false),
                  }
                : {}),
            sourceOnly: expand,
            sameName: false,
            sameContent: false,
        };
        itemList.push(item);
        if (itemList.length === 1 || itemList.length % 50 === 0) {
            const status = await prisma.workflowState.updateMany({
                where: {
                    id,
                    status: "ANALYZING",
                    schemaVersion: row.schemaVersion,
                },
                data: { snapshot: { parsed: itemList.length } },
            });
            if (!status.count) throw new Error("已取消");
        }
        if (!expand) return;
        if (extension !== "zip" && extension !== "rar")
            throw new Error("僅支援 ZIP、RAR 解壓縮");
        const stats = await statfs(dir);
        const limit = Math.min(
            remaining,
            Math.floor(stats.bavail * stats.bsize * 0.75) -
                analysis.size -
                52428800,
        );
        if (limit <= 0) throw new Error("暫存空間不足");
        const { extractedFileList, processDir } = await extractStagedArchive(
            file,
            extension,
            limit,
        );
        if (!extractedFileList.length) throw new Error("壓縮檔內無檔案");
        extractedFileList.sort((a, b) =>
            path.basename(a).localeCompare(path.basename(b), undefined, {
                numeric: true,
                sensitivity: "base",
            }),
        );
        for (const entry of extractedFileList) {
            remaining -= (await fs.stat(entry)).size;
            if (remaining < 0) throw new Error("解壓總量超過上限");
            const child = randomUUID();
            const childPath = path
                .relative(path.join(processDir, "extracted"), entry)
                .split(path.sep)
                .join("/");
            await fs.move(entry, stagedPath(id, child));
            await inspect(
                child,
                path.basename(entry),
                relative + "/" + childPath,
                itemId,
                depth - 1,
            );
        }
    }
    const depth =
        operation === "NEW_VERSION"
            ? 0
            : operation === "APPEND_FILES"
              ? data.target?.compression === "EXTRACT"
                  ? 1
                  : 0
              : 3;
    for (const slot of data.uploadList) {
        if (!slot.uploadId || !slot.done) throw new Error("傳輸未完成");
        const input = path.join(TMP_TUS, slot.uploadId);
        if ((await fs.stat(input)).size !== slot.size)
            throw new Error("上傳檔案大小不符");
        await fs.ensureDir(path.dirname(stagedPath(id, slot.id)));
        await fs.link(input, stagedPath(id, slot.id));
        await inspect(slot.id, slot.name, slot.path, null, depth);
    }
    const { revision, stamp, displayId, current, nameSet, checksumSet } =
        await readDependencies(data);
    const nameMap = new Map<string, number>(),
        checksumMap = new Map<string, number>();
    for (const item of itemList) {
        nameMap.set(item.name, (nameMap.get(item.name) ?? 0) + 1);
        if (item.checksum)
            checksumMap.set(
                item.checksum,
                (checksumMap.get(item.checksum) ?? 0) + 1,
            );
    }
    for (const item of itemList) {
        item.sameName =
            nameSet.has(item.name) || (nameMap.get(item.name) ?? 0) > 1;
        item.sameContent =
            !!item.checksum &&
            (checksumSet.has(item.checksum) ||
                (checksumMap.get(item.checksum) ?? 0) > 1);
    }
    return {
        ...data,
        metadataMap: PlanData.shape.metadataMap.parse(metadataMap),
        itemList,
        revision,
        displayId,
        stamp,
        current,
        parsed: itemList.length,
    };
}
