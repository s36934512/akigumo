import { HTTPException } from "hono/http-exception";
import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { findEntityStateByIdList } from "#app/modules/archive/archive-query/list-archive/list-archive.repository.js";
import { findFileFormatMap } from "#app/modules/archive/file-format.js";
import { isVisibleConcept } from "#app/modules/graph/cypher/concept.js";

import { searchArchive } from "../index/archive/archive-index.service.js";
import { searchConcept } from "../index/ontology/ontology-index.service.js";
import { findSearchArchiveList } from "./global-search.graph-repository.js";
import {
    type GlobalSearchRequest,
    GlobalSearchResponseSchema,
    type SearchMatch,
} from "./global-search.schema.js";

const candidateLimit = 100;

type ArchiveHit = Awaited<ReturnType<typeof searchArchive>>["hits"][number];

type DirectMatch = {
    rank: number;
    matchList: SearchMatch[];
};

type ConceptMap = Awaited<ReturnType<typeof resolveConceptMap>>;

const ConceptReferenceSchema = z.object({
    conceptId: z.uuid(),
    stateId: z.uuid(),
    createdAt: z.preprocess(
        (value) => (neo4j.isDateTime(value) ? value.toStandardDate() : value),
        z.date(),
    ),
});

const conceptQuery = `
    UNWIND $conceptIdList AS conceptId

    MATCH (c:Concept {id: conceptId})
        -[h:HAS_STATE]->(state:EntityState)
    WHERE ${isVisibleConcept("c", "ch")}
        AND h.validToRevision IS NULL

    RETURN
        c.id AS conceptId,
        state.id AS stateId,
        c.createdAt AS createdAt
`;

function groupResult<T>(resultList: T[], limit: number, truncated: boolean) {
    const returnedList = resultList.slice(0, limit);

    return {
        resultList: returnedList,
        returnedCount: returnedList.length,
        truncated: truncated || resultList.length > limit,
    };
}

function buildDirectMatchList(hit: ArchiveHit): SearchMatch[] {
    const matchList: SearchMatch[] = [];

    if (hit._matchesPosition?.name?.length) {
        matchList.push({ source: "NAME" });
    }

    if (hit._matchesPosition?.description?.length) {
        matchList.push({ source: "DESCRIPTION" });
    }

    return matchList.length ? matchList : [{ source: "UNSPECIFIED" }];
}

async function searchCandidates({
    keyword,
    targetList,
    includeConceptArchives,
}: GlobalSearchRequest) {
    const showArchive = targetList.includes("ARCHIVE");
    const showConcept = targetList.includes("CONCEPT");
    const expand = showArchive && includeConceptArchives;

    const options = {
        limit: candidateLimit + 1,
        offset: 0,
    };

    const [archiveResult, conceptResult] = await Promise.all([
        showArchive
            ? searchArchive(keyword, {
                  ...options,
                  showMatchesPosition: true,
              })
            : undefined,

        showConcept || expand
            ? searchConcept(keyword, {
                  ...options,
                  attributesToSearchOn: ["name"],
              })
            : undefined,
    ]);

    const archiveHitList = archiveResult?.hits ?? [];
    const conceptHitList = conceptResult?.hits ?? [];

    const directMap = new Map<string, DirectMatch>();

    for (const [rank, hit] of archiveHitList
        .slice(0, candidateLimit)
        .entries()) {
        directMap.set(hit.id, {
            rank,
            matchList: buildDirectMatchList(hit),
        });
    }

    const conceptRankMap = new Map(
        conceptHitList
            .slice(0, candidateLimit)
            .map(({ id }, rank) => [id, rank]),
    );

    const conceptOverflow = conceptHitList.length > candidateLimit;

    return {
        directMap,
        conceptRankMap,
        archiveOverflow:
            archiveHitList.length > candidateLimit ||
            (expand && conceptOverflow),
        conceptOverflow,
    };
}

async function resolveConceptMap(rankMap: Map<string, number>) {
    const conceptIdList = [...rankMap.keys()];

    const { records } = conceptIdList.length
        ? await driver.executeQuery(
              conceptQuery,
              { conceptIdList },
              { database: "neo4j" },
          )
        : { records: [] };

    const referenceList = ConceptReferenceSchema.array().parse(
        records.map((record) => record.toObject()),
    );

    const referenceMap = new Map(
        referenceList.map((item) => [item.conceptId, item]),
    );

    if (referenceMap.size !== referenceList.length) {
        throw new HTTPException(503, {
            message: "CONCEPT_PROJECTION_STALE",
        });
    }

    const stateList = await findEntityStateByIdList(
        referenceList.map((item) => item.stateId),
    );

    const stateMap = new Map(stateList.map((state) => [state.id, state]));

    const rankedList = [...rankMap.entries()].flatMap(([conceptId, rank]) => {
        const reference = referenceMap.get(conceptId);

        if (!reference) {
            return [];
        }

        const state = stateMap.get(reference.stateId);

        if (!state) {
            throw new HTTPException(503, {
                message: "CONCEPT_PROJECTION_STALE",
            });
        }

        return [
            {
                rank,
                concept: {
                    id: conceptId,
                    name: state.name,
                    description: state.description,
                    metadata: state.metadata,
                    createdAt: reference.createdAt.toISOString(),
                    updatedAt: state.createdAt.toISOString(),
                },
            },
        ];
    });

    return new Map(rankedList.map((entry) => [entry.concept.id, entry]));
}

function buildArchiveMatch(
    direct: DirectMatch | undefined,
    conceptIdList: string[],
    conceptMap: ConceptMap,
) {
    const matchList = [...(direct?.matchList ?? [])];

    let bestConceptRank: number | undefined;

    for (const conceptId of conceptIdList) {
        const entry = conceptMap.get(conceptId);

        if (!entry) {
            continue;
        }

        matchList.push({
            source: "CONCEPT",
            conceptId,
            name: entry.concept.name,
        });

        if (bestConceptRank === undefined || entry.rank < bestConceptRank) {
            bestConceptRank = entry.rank;
        }
    }

    const rank = direct?.rank ?? bestConceptRank;

    if (rank === undefined) {
        return undefined;
    }

    return {
        isDirect: direct !== undefined,
        rank,
        matchList,
    };
}

async function buildArchiveGroup(
    directMap: Map<string, DirectMatch>,
    conceptMap: ConceptMap,
    limit: number,
    overflow: boolean,
) {
    const rowList = await findSearchArchiveList(
        [...directMap.keys()],
        [...conceptMap.keys()],
    );

    if (
        new Set(rowList.map((item) => item.archiveId)).size !== rowList.length
    ) {
        throw new HTTPException(503, {
            message: "ARCHIVE_PROJECTION_STALE",
        });
    }

    const [stateList, formatMap] = await Promise.all([
        findEntityStateByIdList(rowList.map((item) => item.stateId)),

        findFileFormatMap(
            rowList.flatMap((item) =>
                item.currentFileId ? [item.currentFileId] : [],
            ),
        ),
    ]);

    const stateMap = new Map(stateList.map((state) => [state.id, state]));

    const rankedList = rowList.flatMap((item) => {
        const {
            archiveId,
            stateId,
            createdAt,
            type,
            currentFileId,
            conceptIdList,
        } = item;

        const state = stateMap.get(stateId);

        const currentFileFormat = currentFileId
            ? formatMap.get(currentFileId)
            : null;

        if (!state || currentFileFormat === undefined) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        const match = buildArchiveMatch(
            directMap.get(archiveId),
            conceptIdList,
            conceptMap,
        );

        if (!match) {
            return [];
        }

        return [
            {
                ...match,
                archive: {
                    id: archiveId,
                    type,
                    name: state.name,
                    description: state.description,
                    metadata: state.metadata,
                    createdAt: createdAt.toISOString(),
                    updatedAt: state.createdAt.toISOString(),
                },
                currentFileId,
                currentFileFormat,
            },
        ];
    });

    rankedList.sort((a, b) => {
        if (a.isDirect !== b.isDirect) {
            return a.isDirect ? -1 : 1;
        }

        return (
            a.rank - b.rank ||
            b.matchList.length - a.matchList.length ||
            a.archive.id.localeCompare(b.archive.id)
        );
    });

    return groupResult(
        rankedList.map(({ isDirect, rank, ...item }) => item),
        limit,
        overflow || rowList.some((row) => row.truncated),
    );
}

export async function searchGlobal(request: GlobalSearchRequest) {
    const { targetList, includeConceptArchives, limit } = request;

    const candidate = await searchCandidates(request);

    const conceptMap = await resolveConceptMap(candidate.conceptRankMap);

    const concept = targetList.includes("CONCEPT")
        ? groupResult(
              Array.from(conceptMap.values(), (entry) => entry.concept),
              limit,
              candidate.conceptOverflow,
          )
        : groupResult([], limit, false);

    const archive = targetList.includes("ARCHIVE")
        ? await buildArchiveGroup(
              candidate.directMap,
              includeConceptArchives ? conceptMap : new Map(),
              limit,
              candidate.archiveOverflow,
          )
        : groupResult([], limit, false);

    return GlobalSearchResponseSchema.parse({
        archive,
        concept,
    });
}
