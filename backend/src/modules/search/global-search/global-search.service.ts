import { prisma } from "#app/infrastructure/database/prisma.js";
import { findArchiveByIdList } from "#app/modules/archive/archive-query/list-archive/list-archive.repository.js";
import { findCurrentFileFormatMap } from "#app/modules/archive/file-format.js";

import type { GlobalSearchRequest, SearchMatch } from "./global-search.schema.js";
import { searchArchive } from "../index/archive/archive-index.service.js";
import { searchConcept } from "../index/ontology/ontology-index.service.js";
import { findSearchArchiveList } from "./global-search.graph-repository.js";

const candidateLimit = 100;

type ArchiveHit = Awaited<ReturnType<typeof searchArchive>>["hits"][number];
type DirectMatch = { rank: number; matchList: SearchMatch[] };
type ConceptMap = Awaited<ReturnType<typeof resolveConceptMap>>;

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

    if (hit._matchesPosition?.name?.length) matchList.push({ source: "NAME" });
    if (hit._matchesPosition?.description?.length)
        matchList.push({ source: "DESCRIPTION" });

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
    const options = { limit: candidateLimit + 1, offset: 0 };
    const [archiveResult, conceptResult] = await Promise.all([
        showArchive
            ? searchArchive(keyword, { ...options, showMatchesPosition: true })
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
        directMap.set(hit.id, { rank, matchList: buildDirectMatchList(hit) });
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
    const conceptList = rankMap.size
        ? await prisma.concept.findMany({
              where: { id: { in: [...rankMap.keys()] }, deletedAt: null },
              omit: { systemMetadata: true },
          })
        : [];
    const entityMap = new Map(
        conceptList.map((concept) => [concept.id, concept]),
    );
    const rankedMap = new Map<
        string,
        { rank: number; concept: (typeof conceptList)[number] }
    >();

    for (const [id, rank] of rankMap) {
        const concept = entityMap.get(id);
        if (concept) rankedMap.set(id, { rank, concept });
    }

    return rankedMap;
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

        if (!entry) continue;

        matchList.push({
            source: "CONCEPT",
            conceptId,
            name: entry.concept.name,
        });

        if (bestConceptRank === undefined || entry.rank < bestConceptRank)
            bestConceptRank = entry.rank;
    }

    const rank = direct?.rank ?? bestConceptRank;

    if (rank === undefined) return undefined;

    return { isDirect: direct !== undefined, rank, matchList };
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

    const [archiveList, formatMap] = await Promise.all([
        findArchiveByIdList(rowList.map((row) => row.id)),
        findCurrentFileFormatMap(rowList),
    ]);

    const archiveMap = new Map(
        archiveList.map((archive) => [archive.id, archive]),
    );

    const rankedList = rowList.flatMap(
        ({ id, currentFileId, conceptIdList }) => {
            const archive = archiveMap.get(id);
            if (!archive) return [];

            const match = buildArchiveMatch(
                directMap.get(id),
                conceptIdList,
                conceptMap,
            );
            if (!match) return [];

            return [
                {
                    ...match,
                    archive,
                    currentFileId,
                    currentFileFormat: currentFileId
                        ? formatMap.get(currentFileId)
                        : undefined,
                },
            ];
        },
    );

    rankedList.sort((a, b) => {
        if (a.isDirect !== b.isDirect) return a.isDirect ? -1 : 1;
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

    return { archive, concept };
}
