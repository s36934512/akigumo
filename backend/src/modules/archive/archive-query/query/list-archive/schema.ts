import { z } from "zod";

import { ArchiveTypeSchema } from "#app/generated/zod/schemas/index.js";

import {
    IncludeSchema,
    QueryScopeSchema,
    SortSchema,
} from "../../api/schema.js";

export const ArchiveStructureQuerySchema = z.object({
    scope: QueryScopeSchema,
    showDeleted: z.boolean().default(false),
    archiveType: z.array(ArchiveTypeSchema).default([]),
    include: IncludeSchema.prefault({}),
});
export type ArchiveStructureQuery = z.infer<typeof ArchiveStructureQuerySchema>;

export const ListArchiveQuerySchema = ArchiveStructureQuerySchema.extend({
    search: z.string().trim().default(""),
    sort: z
        .array(SortSchema)
        .default([{ field: "position", direction: "asc" }])
        .superRefine((sortList, ctx) => {
            const fieldList = sortList.map((item) => item.field);

            if (new Set(fieldList).size !== fieldList.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "排序欄位不可重複",
                });
            }
        }),
    page: z.int().min(1).default(1),
    pageSize: z.int().min(1).max(100).default(30),
});
