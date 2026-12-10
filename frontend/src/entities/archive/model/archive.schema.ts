import { z } from "zod";

import { GetApiV1IdArchiveId200 } from "#app/shared/api/generated-zod/model";

export const ArchiveSchema = GetApiV1IdArchiveId200.shape.archive;

export type Archive = z.infer<typeof ArchiveSchema>;

export const ArchiveTypeSchema = ArchiveSchema.shape.type;

export type ArchiveType = z.infer<typeof ArchiveTypeSchema>;

export const ArchivePreviewItemSchema = z.object({
    archive: ArchiveSchema.pick({
        id: true,
        name: true,
    }),
    currentFileId: z.uuid().nullable(),
});

export type ArchivePreviewItem = z.infer<typeof ArchivePreviewItemSchema>;
