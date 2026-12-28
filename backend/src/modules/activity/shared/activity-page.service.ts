import { z } from "zod";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { isActivePlacement } from "#app/modules/graph/cypher/archive.js";

export async function describeActivityList<T extends { archiveId: string }>(
    itemList: T[],
) {
    if (!itemList.length) return [];
    const idList = [...new Set(itemList.map((item) => item.archiveId))];
    const [archiveList, result] = await Promise.all([
        prisma.archive.findMany({
            where: { id: { in: idList } },
            select: { id: true, name: true },
        }),
        driver.executeQuery(
            `UNWIND $idList AS id MATCH (p)-[r:CONTAINS]->(a:Archive {id:id})
 WHERE ${isActivePlacement("p", "r")}
 RETURN DISTINCT a.id AS archiveId`,
            { idList },
            { database: "neo4j" },
        ),
    ]);
    const nameMap = new Map(archiveList.map((item) => [item.id, item.name]));
    const visibleSet = new Set(
        result.records.map((record) => z.uuid().parse(record.get("archiveId"))),
    );
    return itemList.map((item) => ({
        ...item,
        archiveName: nameMap.get(item.archiveId) ?? null,
        available:
            nameMap.has(item.archiveId) && visibleSet.has(item.archiveId),
    }));
}

export async function getHistoryPage<T extends { archiveId: string }>(
    rowList: T[],
    offset: number,
    limit: number,
) {
    return {
        itemList: await describeActivityList(rowList.slice(0, limit)),
        nextOffset: rowList.length > limit ? offset + limit : null,
    };
}
