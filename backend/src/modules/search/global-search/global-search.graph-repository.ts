import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { isVisibleArchive } from "#app/modules/graph/cypher/archive.js";
import {
    hasArchiveConcept,
    isVisibleConcept,
    isVisibleStatement,
    matchDirectConcept,
    matchStatementConcept,
} from "#app/modules/graph/cypher/concept.js";

const visibleArchive = isVisibleArchive("a", "parent", "placement");

const statementVariables = {
    key: "key",
    keyState: "keyState",
    value: "value",
    valueState: "valueState",
};

const relatedLimit = 100;

const query = `
    CALL () {
        UNWIND range(0, size($conceptIdList) - 1) AS rank

        MATCH (c:Concept {id: $conceptIdList[rank]})
        WHERE ${isVisibleConcept("c", "ch")}

        CALL (c) {
            MATCH ${matchDirectConcept("a", "c")}
            WHERE a:Archive
            RETURN a

            UNION ALL

            MATCH ${matchStatementConcept("a", "s", "c", true)}
            WHERE a:Archive
                AND ${isVisibleStatement("s", statementVariables)}
            RETURN a
        }

        WITH a, rank
        WHERE ${visibleArchive}
            AND EXISTS {
                MATCH (a)-[h:HAS_STATE]->(:EntityState)
                WHERE h.validToRevision IS NULL
            }

        WITH DISTINCT a.id AS id, rank
        RETURN id, min(rank) AS bestRank
        ORDER BY bestRank, id
        LIMIT ${relatedLimit + 1}
    }

    WITH collect(id) AS relatedIdList

    UNWIND $archiveIdList + relatedIdList[..${relatedLimit}]
        AS archiveId

    WITH DISTINCT
        archiveId,
        size(relatedIdList) > ${relatedLimit} AS truncated

    MATCH (a:Archive {id: archiveId})
        -[h:HAS_STATE]->(state:EntityState)
    WHERE ${visibleArchive}
        AND h.validToRevision IS NULL

    CALL (a) {
        OPTIONAL MATCH (a)-[cover:COVER]->(target:Archive:FileContainer)
        WHERE NOT a:FileContainer
            AND ${isVisibleArchive("target", "owner", "edge")}
            AND cover.validToRevision IS NULL
            AND cover.deletedAt IS NULL

        WITH target, cover
        ORDER BY cover.position, target.id
        LIMIT 1

        RETURN target AS firstCover
    }

    WITH a, state, truncated,
        CASE
            WHEN a:FileContainer THEN a
            ELSE firstCover
        END AS container

    OPTIONAL MATCH (container)-[display:DISPLAY_AS]->(f:File)
    WHERE display.validToRevision IS NULL
        AND display.deletedAt IS NULL

    RETURN
        a.id AS archiveId,
        state.id AS stateId,
        a.createdAt AS createdAt,
        CASE
            WHEN a:FileContainer THEN 'FILE_CONTAINER'
            ELSE 'ARCHIVE'
        END AS type,
        f.id AS currentFileId,
        truncated,
        [
            conceptId IN $conceptIdList
            WHERE ${hasArchiveConcept(
                "a",
                "s",
                "c",
                { id: "conceptId" },
                {
                    conceptState: "conceptState",
                    ...statementVariables,
                },
            )}
        ] AS conceptIdList
`;

const RowSchema = z.object({
    archiveId: z.uuid(),
    stateId: z.uuid(),
    createdAt: z.preprocess(
        (value) => (neo4j.isDateTime(value) ? value.toStandardDate() : value),
        z.date(),
    ),
    type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),
    currentFileId: z.uuid().nullable(),
    truncated: z.boolean(),
    conceptIdList: z.uuid().array(),
});

export type SearchArchiveRow = z.infer<typeof RowSchema>;

export async function findSearchArchiveList(
    archiveIdList: string[],
    conceptIdList: string[],
): Promise<SearchArchiveRow[]> {
    if (!archiveIdList.length && !conceptIdList.length) {
        return [];
    }

    const { records } = await driver.executeQuery(
        query,
        { archiveIdList, conceptIdList },
        { database: "neo4j" },
    );

    return records.map((record) => RowSchema.parse(record.toObject()));
}
