import { inject, Service } from "@angular/core";

import type { ArchiveScope } from "../api/archive.api";
import { ArchiveTypeSchema } from "../model/archive.schema";
import { ArchiveCollectionQuery } from "./archive-collection.query";
import { archivePrefetchConfig } from "./archive-prefetch.query";

export const archivePreviewConfig = {
    maxPages: 5,
    prefetch: {
        forward: archivePrefetchConfig.pageCount,
        backward: archivePrefetchConfig.pageCount,
    },
};

@Service()
export class ArchivePreviewQuery {
    private readonly archiveCollectionQuery = inject(ArchiveCollectionQuery);

    collection(scope: ArchiveScope) {
        return this.archiveCollectionQuery.infiniteCollection(
            {
                // Omit view sort so the server uses structural position and ID.
                scope,
                archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
                include: { currentFile: true },
                pageSize: 30,
            },
            archivePreviewConfig.maxPages,
            archivePreviewConfig.prefetch,
        );
    }
}
