import { z } from "zod";

import { ArchiveParentSchema } from "./archive-parent.js";

export const ArchivePlacementSchema = z.object({
    archiveId: z.uuid(),
    parent: ArchiveParentSchema,
    position: z.string(),
});

export type ArchivePlacement = z.infer<typeof ArchivePlacementSchema>;
