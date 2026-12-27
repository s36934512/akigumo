import { z } from "zod";

import { SortSchema } from "../ontology-query.schema.js";

export const ConceptStructureQuerySchema = z.object({
    includeEquivalent: z.boolean().optional(),
    showDeleted: z.boolean().default(false),
});

export type ConceptStructureQuery = z.infer<typeof ConceptStructureQuerySchema>;

export const ListConceptQuerySchema = ConceptStructureQuerySchema.extend({
    search: z.string().trim().default(""),
    sort: z
        .array(SortSchema)
        .default([{ field: "name", direction: "asc" }])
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

export type ListConceptQuery = z.infer<typeof ListConceptQuerySchema>;
