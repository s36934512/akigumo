import { z } from "zod";

export const ArchiveParentSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("ROOT"),
    }),
    z.object({
        type: z.literal("ARCHIVE"),
        archiveId: z.uuid(),
    }),
]);

export type ArchiveParent = z.infer<typeof ArchiveParentSchema>;
