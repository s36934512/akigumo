import type { ArchiveQuery } from "../../api/schema.js";
import { findArchiveStructure } from "./graph-repository.js";
import { findArchiveByIdList } from "./repository.js";

function compareLexicographically(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
}

export async function listArchive(query: ArchiveQuery) {
    const structure = await findArchiveStructure(query);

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
                ...archive,
                position: item.position,
                ...(query.include.currentFile && {
                    currentFileId: item.currentFileId,
                }),
                ...(query.include.conceptList && {
                    conceptList: item.conceptList,
                }),
                ...(query.include.conceptCount && {
                    conceptCount: item.conceptCount,
                }),
            },
        ];
    });

    result.sort((a, b) => {
        for (const item of query.sort) {
            let result = 0;

            switch (item.field) {
                case "position":
                    result = compareLexicographically(a.position, b.position);
                    break;

                case "name":
                    result = a.name.localeCompare(b.name);
                    break;

                case "createdAt":
                    result = a.createdAt.getTime() - b.createdAt.getTime();
                    break;

                case "updatedAt":
                    result = a.updatedAt.getTime() - b.updatedAt.getTime();
                    break;
            }

            if (result !== 0) {
                return item.direction === "asc" ? result : -result;
            }
        }

        return compareLexicographically(a.id, b.id);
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
