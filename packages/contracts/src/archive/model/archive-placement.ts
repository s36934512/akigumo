import { z } from "zod";

export const ArchivePlacementParentSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("ROOT"),
    }),
    z.object({
        type: z.literal("ARCHIVE"),
        archiveId: z.uuid(),
    }),
]);

export const ArchivePlacementSchema = z.object({
    archiveId: z.uuid(),
    parent: ArchivePlacementParentSchema,
    position: z.string(),
});

export type ArchivePlacement = z.infer<typeof ArchivePlacementSchema>;
export type ArchivePlacementParent = z.infer<
    typeof ArchivePlacementParentSchema
>;
