import { z } from "zod";

import { ConceptModelSchema } from "#app/generated/zod/schemas/index.js";
import { PaginationSchema } from "#app/shared/schema/index.js";

const SortFieldSchema = z.enum([
    "name",
    "createdAt",
    "updatedAt",
    "verifiedAt",
]);

const SortDirectionSchema = z.enum(["asc", "desc"]);

export const SortSchema = z.object({
    field: SortFieldSchema,
    direction: SortDirectionSchema,
});

export const ConceptQuerySchema = z.object({
    includeEquivalent: z.boolean().optional(),
    showDeleted: z.boolean().default(false),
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

export type ConceptQuery = z.infer<typeof ConceptQuerySchema>;

export const RequestSchema = ConceptQuerySchema;

export const ResponseSchema = z.object({
    conceptList: ConceptModelSchema.omit({
        systemMetadata: true,
    }).array(),
    pagination: PaginationSchema,
});

export type ConceptQueryResponse = z.infer<typeof ResponseSchema>;
