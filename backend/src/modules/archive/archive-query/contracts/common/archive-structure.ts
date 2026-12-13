import { z } from "zod";

import { ArchiveTypeSchema } from "#app/generated/zod/schemas/index.js";

export const ArchiveQueryScopeSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("ROOT"),
    }),
    z.object({
        type: z.literal("PARENT"),
        parentId: z.uuid(),
    }),
]);

export const ArchiveStructureFilterSchema = z.object({
    scope: ArchiveQueryScopeSchema,
    showDeleted: z.boolean().default(false),
    archiveType: ArchiveTypeSchema.array().default([]),
});

export type ArchiveStructureFilter = z.output<
    typeof ArchiveStructureFilterSchema
>;
