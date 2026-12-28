import { z } from "zod";
import { ArchiveCollectionItemSchema } from "#app/modules/archive/archive-query/list-archive/list-archive.response-schema.js";

export const RecommendationSchema = z.object({
    mode: z.enum([
        "RANDOM",
        "NEVER_IMPRESSED",
        "NEVER_VIEWED",
        "STALE_IMPRESSION",
        "STALE_VIEW",
    ]),
    scope: z.discriminatedUnion("type", [
        z.object({ type: z.literal("ALL") }),
        z.object({ type: z.literal("COLLECTION"), id: z.uuid() }),
        z.object({ type: z.literal("CONCEPT"), id: z.uuid() }),
    ]),
    limit: z.int().min(1).max(100),
    days: z.int().min(1).max(36500).default(30),
});
export type Recommendation = z.output<typeof RecommendationSchema>;
export const RecommendationResultSchema = z.object({
    archiveList: ArchiveCollectionItemSchema.array(),
});
