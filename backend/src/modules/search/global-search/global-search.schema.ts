import { z } from "@hono/zod-openapi";

import { ArchiveByIdResponseSchema } from "#app/modules/archive/archive-by-id/archive-by-id.schema.js";

export const GlobalSearchRequestSchema = z.object({
    keyword: z.string().trim().min(1),

    targetList: z
        .enum(["ARCHIVE", "CONCEPT"])
        .array()
        .min(1)
        .max(2)
        .default(["ARCHIVE", "CONCEPT"]),

    includeConceptArchives: z.boolean().default(true),

    limit: z.int().min(1).max(50).default(20).describe("每組最多回傳筆數"),
});

export type GlobalSearchRequest = z.infer<typeof GlobalSearchRequestSchema>;

const MatchSchema = z.discriminatedUnion("source", [
    z.object({
        source: z.enum(["NAME", "DESCRIPTION", "UNSPECIFIED"]),
    }),
    z.object({
        source: z.literal("CONCEPT"),
        conceptId: z.uuid(),
        name: z.string(),
    }),
]);

export type SearchMatch = z.infer<typeof MatchSchema>;

const GroupSchema = z.object({
    returnedCount: z.int().nonnegative(),

    truncated: z.boolean().describe("候選集或回傳筆數受限，可能仍有其他結果"),
});

const ArchiveSearchResultSchema = ArchiveByIdResponseSchema.pick({
    archive: true,
    currentFileId: true,
    currentFileFormat: true,
}).extend({
    matchList: MatchSchema.array(),
});

const ConceptSearchResultSchema = ArchiveByIdResponseSchema.shape.archive.pick({
    id: true,
    name: true,
    description: true,
    metadata: true,
    createdAt: true,
    updatedAt: true,
});

export const GlobalSearchResponseSchema = z.object({
    archive: GroupSchema.extend({
        resultList: ArchiveSearchResultSchema.array(),
    }),

    concept: GroupSchema.extend({
        resultList: ConceptSearchResultSchema.array(),
    }),
});

export type GlobalSearchResponse = z.infer<typeof GlobalSearchResponseSchema>;
