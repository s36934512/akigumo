import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";
import { findArchiveStructure } from "./graph-repository.js";
import { findArchiveByIdList } from "./repository.js";

function compareLexicographically(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

export async function listArchive(query: ListArchiveQuery) {
    const structure = await findArchiveStructure({
        scope: query.scope,
        showDeleted: query.showDeleted,
        archiveType: query.archiveType,
        include: query.include,
    });

    const archiveList = await findArchiveByIdList(
        structure.map((item) => item.id),
        query.search,
    );

    const archiveMap = new Map(
        archiveList.map((archive) => [archive.id, archive]),
    );

    const result = structure.flatMap((item) => {
        const archive = archiveMap.get(item.id);

        if (!archive) return [];

        return [
            {
                archive,
                placement: {
                    parent:
                        query.scope.type === "PARENT"
                            ? {
                                  type: "ARCHIVE" as const,
                                  archiveId: query.scope.parentId,
                              }
                            : {
                                  type: "ROOT" as const,
                              },
                    position: item.position,
                    deletionId: item.deletionId,
                    deletedAt: item.deletedAt,
                },
                ...(query.include.currentFile && {
                    currentFileId: item.currentFileId ?? null,
                }),
                ...(query.include.conceptList && {
                    conceptList: item.conceptList ?? [],
                }),
                ...(query.include.conceptCount && {
                    conceptCount: item.conceptCount ?? 0,
                }),
            },
        ];
    });

    result.sort((a, b) => {
        for (const item of query.sort) {
            let result = 0;

            switch (item.field) {
                case "position":
                    result = compareLexicographically(
                        a.placement.position,
                        b.placement.position,
                    );
                    break;

                case "name":
                    result = a.archive.name.localeCompare(b.archive.name);
                    break;

                case "createdAt":
                    result =
                        a.archive.createdAt.getTime() -
                        b.archive.createdAt.getTime();
                    break;

                case "updatedAt":
                    result =
                        a.archive.updatedAt.getTime() -
                        b.archive.updatedAt.getTime();
                    break;
            }

            if (result !== 0) {
                return item.direction === "asc" ? result : -result;
            }
        }

        return compareLexicographically(a.archive.id, b.archive.id);
    });

    const total = result.length;
    const start = (query.page - 1) * query.pageSize;

    const filteredArchiveList = result.slice(start, start + query.pageSize);

    const totalPage = Math.ceil(total / query.pageSize);

    return {
        archiveList: filteredArchiveList,
        pagination: {
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPage,
            hasNextPage: query.page < totalPage,
        },
    };
}
