import { inject, Service } from "@angular/core";
import { ArchiveQuery } from "./archive.query";
import { ArchiveTypeSchema } from "./archive.schema";

@Service()
export class ArchivePreviewQuery {
    private readonly archiveQuery = inject(ArchiveQuery);

    cover(archiveId: string) {
        return this.archiveQuery.collection({
            scope: { type: "PARENT", parentId: archiveId },
            archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
            pageSize: 1,
            include: { currentFile: true },
        });
    }

    collection(archiveId: string) {
        return this.archiveQuery.infiniteCollection({
            scope: { type: "PARENT", parentId: archiveId },
            archiveType: [ArchiveTypeSchema.enum.FILE_CONTAINER],
            pageSize: 30,
            include: { currentFile: true },
        });
    }
}
