import { z } from "zod";

import { ArchiveSchema } from "./archive.js";

export const ArchiveDisplayItemSchema = z.object({
    archive: ArchiveSchema,
    currentFileId: z.uuid().nullable(),
});

export type ArchiveDisplayItem = z.infer<typeof ArchiveDisplayItemSchema>;
