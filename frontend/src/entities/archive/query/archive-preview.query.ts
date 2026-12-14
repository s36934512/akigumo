import { inject, Service } from "@angular/core";
import { ArchiveTypeSchema } from "../model/archive.schema";
import { ArchiveCollectionQuery } from "./archive-collection.query";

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
        return this.archiveCollectionQuery.infiniteCollection({
            scope: { type: "PARENT", parentId: archiveId },
            archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
            pageSize: 30,
            include: { currentFile: true },
        });
    }
}
