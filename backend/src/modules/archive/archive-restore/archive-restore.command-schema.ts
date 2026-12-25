import { z } from "zod";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

export const ArchiveRestoreCommandSchema = z.object({
    deletionId: z.uuid(),
    parent: ArchiveParentSchema,
    excludedArchiveIdList: z.uuid().array(),
});

export type ArchiveRestoreCommand = z.infer<typeof ArchiveRestoreCommandSchema>;

export const ArchiveRestoreResultSchema = z.object({
    deletionId: z.uuid(),
    restoredRelationshipCount: z.int().nonnegative(),
    remainingArchiveIdList: z.uuid().array(),
});

export type ArchiveRestoreResult = z.infer<typeof ArchiveRestoreResultSchema>;
