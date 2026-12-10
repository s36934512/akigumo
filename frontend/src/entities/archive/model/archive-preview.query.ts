import { inject, Service } from "@angular/core";
import {
    infiniteQueryOptions,
    queryOptions,
} from "@tanstack/angular-query-experimental";

import { ArchiveQuery } from "./archive.query";
import { ArchiveTypeSchema } from "./archive.schema";

@Service()
export class ArchivePreviewQuery {
    private readonly archiveQuery = inject(ArchiveQuery);

    cover(archiveId: string) {
        return queryOptions({
            queryKey: ["archive", archiveId, "preview", "cover"],
            queryFn: () =>
                this.archiveQuery.fetchCollection({
                    scope: {
                        type: "PARENT",
                        parentId: archiveId,
                    },
                    archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
                    page: 1,
                    pageSize: 1,
                    include: { currentFile: true },
                }),
        });
    }

    collection(archiveId: string) {
        return infiniteQueryOptions({
            queryKey: ["archive", archiveId, "preview", "collection"],
            initialPageParam: 1,
            queryFn: ({ pageParam }) =>
                this.archiveQuery.fetchCollection({
                    scope: {
                        type: "PARENT",
                        parentId: archiveId,
                    },
                    archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
                    page: pageParam,
                    pageSize: 30,
                    include: { currentFile: true },
                }),
            getNextPageParam: (lastPage) =>
                lastPage.pagination.hasNextPage
                    ? lastPage.pagination.page + 1
                    : undefined,
        });
    }
}
