import { z } from "zod";

import { ArchiveSchema } from "../archive.js";
import { ArchivePlacementSchema } from "../archive-placement.js";

export const ArchiveCollectionItemSchema = z.object({
    archive: ArchiveSchema,

    placement: ArchivePlacementSchema.omit({
        archiveId: true,
    }),

    currentFileId: z.uuid().nullable().optional(),

    conceptList: z
        .array(
            z.object({
                conceptId: z.uuid(),
                type: z.string().nullable(),
            }),
        )
        .optional(),

    conceptCount: z.int().nonnegative().optional(),
});

export type ArchiveCollectionItem = z.infer<typeof ArchiveCollectionItemSchema>;
