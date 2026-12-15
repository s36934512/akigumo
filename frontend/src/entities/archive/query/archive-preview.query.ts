import { inject, Service } from "@angular/core";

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

    cover(archiveId: string) {
        return this.archiveCollectionQuery.collection({
            scope: { type: "PARENT", parentId: archiveId },
            archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
            pageSize: 1,
            include: { currentFile: true },
        });
    }

    collection(archiveId: string) {
        return this.archiveCollectionQuery.infiniteCollection(
            {
                scope: { type: "PARENT", parentId: archiveId },
                archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
                pageSize: 30,
                include: { currentFile: true },
            },
            archivePreviewConfig.maxPages,
            archivePreviewConfig.prefetch,
        );
    }
}
