import { z } from "zod";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { isActivePlacement } from "#app/modules/graph/cypher/archive.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

export async function describeActivityList<T extends { archiveId: string }>(
    itemList: T[],
) {
    if (!itemList.length) {
        return [];
    }
    const idList = [...new Set(itemList.map((item) => item.archiveId))];
    const [result] = await Promise.all([
        driver.executeQuery(
            `UNWIND $idList AS id MATCH (p)-[r:CONTAINS]->(a:Archive {id:id})
 WHERE ${isActivePlacement("p", "r")}
 MATCH (a)-[h:HAS_STATE]->(state:EntityState) WHERE ${isCurrentState("h")} AND ${isActiveNode("a")} RETURN DISTINCT a.id AS archiveId,state.name AS name`,
            { idList },
            { database: "neo4j" },
        ),
    ]);
    const nameMap = new Map(
        result.records.map((record) => [
            z.uuid().parse(record.get("archiveId")),
            z.string().parse(record.get("name")),
        ]),
    );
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
