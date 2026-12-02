import { z } from "zod";

import { ArchiveSchema } from "../archive.js";

export const ArchiveDetailSchema = z.object({
    archive: ArchiveSchema,
    currentFileId: z.uuid().nullable(),
    conceptList: z.array(
        z.object({
            conceptId: z.uuid(),
            type: z.string().nullable(),
        }),
    ),
});

export type ArchiveDetail = z.infer<typeof ArchiveDetailSchema>;
