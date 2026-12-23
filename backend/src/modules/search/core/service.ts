import { prisma } from "#app/infrastructure/database/prisma.js";
import { findArchiveByIdList } from "#app/modules/archive/archive-query/query/list-archive/repository.js";
import { findCurrentFileFormatMap } from "#app/modules/archive/file-format.js";
import type { GlobalSearchRequest, SearchMatch } from "../api/global-schema.js";
import { searchArchive } from "../archive-search-index/core/service.js";
import { searchConcept } from "../ontology-search-index/core/service.js";
import { findSearchArchiveList } from "./graph-repository.js";

const candidateLimit = 100;

function groupResult<T>(resultList: T[], limit: number, truncated: boolean) {
    return {
        resultList: resultList.slice(0, limit),
        returnedCount: Math.min(resultList.length, limit),
        truncated: truncated || resultList.length > limit,
    };
}

export async function searchGlobal({
    keyword,
    targetList,
    includeConceptArchives,
    limit,
}: GlobalSearchRequest) {
    const showArchive = targetList.includes("ARCHIVE");
    const showConcept = targetList.includes("CONCEPT");
    const expand = showArchive && includeConceptArchives;
    const options = { limit: candidateLimit + 1, offset: 0 };
    const [archiveResult, conceptResult] = await Promise.all([
        showArchive ? searchArchive(keyword, { ...options, showMatchesPosition: true }) : undefined,
        showConcept || expand
            ? searchConcept(keyword, { ...options, attributesToSearchOn: ["name"] })
            : undefined,
    ]);
    const directMap = new Map(
        (archiveResult?.hits ?? []).slice(0, candidateLimit).map((hit, rank) => {
            const matchList: SearchMatch[] = [];
            if (hit._matchesPosition?.name?.length) matchList.push({ source: "NAME" });
            if (hit._matchesPosition?.description?.length)
                matchList.push({ source: "DESCRIPTION" });
            if (!matchList.length) matchList.push({ source: "TEXT" });
            return [hit.id, { rank, matchList }];
        }),
    );
    const conceptRankMap = new Map(
        (conceptResult?.hits ?? []).slice(0, candidateLimit).map(({ id }, rank) => [id, rank]),
    );
    const conceptList = conceptRankMap.size
        ? await prisma.concept.findMany({
              where: { id: { in: [...conceptRankMap.keys()] }, deletedAt: null },
              omit: { systemMetadata: true },
          })
        : [];
    conceptList.sort(
        (a, b) => conceptRankMap.get(a.id)! - conceptRankMap.get(b.id)! || a.id.localeCompare(b.id),
    );
    const conceptMap = new Map(conceptList.map((item) => [item.id, item]));
    const rowList = await findSearchArchiveList(
        [...directMap.keys()],
        expand ? [...conceptMap.keys()] : [],
    );
    const [archiveList, formatMap] = await Promise.all([
        findArchiveByIdList(rowList.map((row) => row.id)),
        findCurrentFileFormatMap(rowList),
    ]);
    const archiveMap = new Map(archiveList.map((item) => [item.id, item]));
    const rankedList = rowList.flatMap(({ id, currentFileId, conceptIdList }) => {
        const archive = archiveMap.get(id);
        if (!archive) return [];
        const direct = directMap.get(id);
        const matchList = [...(direct?.matchList ?? [])];
        for (const conceptId of conceptIdList) {
            const concept = conceptMap.get(conceptId);
            if (concept) matchList.push({ source: "CONCEPT", conceptId, name: concept.name });
        }
        if (!matchList.length) return [];
        // Independent ordinal bands. Graph returns concept IDs in Meilisearch order.
        const rank = direct?.rank ?? candidateLimit + conceptRankMap.get(conceptIdList[0])!;
        return [
            {
                rank,
                archive,
                currentFileId,
                currentFileFormat: currentFileId ? formatMap.get(currentFileId) : undefined,
                matchList,
            },
        ];
    });
    rankedList.sort(
        (a, b) =>
            a.rank - b.rank ||
            b.matchList.length - a.matchList.length ||
            a.archive.id.localeCompare(b.archive.id),
    );
    const conceptOverflow = (conceptResult?.hits.length ?? 0) > candidateLimit;
    const archiveOverflow =
        (archiveResult?.hits.length ?? 0) > candidateLimit ||
        (expand && conceptOverflow) ||
        rowList.some((row) => row.truncated);
    return {
        archive: groupResult(
            rankedList.map(({ rank, ...item }) => item),
            limit,
            archiveOverflow,
        ),
        concept: groupResult(showConcept ? conceptList : [], limit, showConcept && conceptOverflow),
    };
}
