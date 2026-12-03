import { z } from "zod";

import { ArchiveCollectionItemSchema } from "./archive-collection-item.js";

export const ArchiveDeletionSummarySchema = z.object({
    id: z.uuid(),
    rootArchiveId: z.uuid(),
    deletedAt: z.coerce.date(),
    archive: ArchiveCollectionItemSchema.optional(),
    archiveCount: z.number().min(0),
});

export type ArchiveDeletionSummary = z.infer<
    typeof ArchiveDeletionSummarySchema
>;
