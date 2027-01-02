import { z } from "zod";

import { PaginationSchema } from "#app/shared/schema/index.js";
import { JsonValueSchema } from "#app/shared/schema/json.js";

const SortFieldSchema = z.enum(["name", "createdAt", "updatedAt"]);

const SortDirectionSchema = z.enum(["asc", "desc"]);

export const SortSchema = z.object({
    field: SortFieldSchema,
    direction: SortDirectionSchema,
});

export const ConceptQuerySchema = z.object({
    includeEquivalent: z.boolean().optional(),
    conceptIdList: z.uuid().array().optional(),
    search: z.string().trim().default(""),
    sort: z
        .array(SortSchema)
        .min(1)
        .superRefine((sortList, ctx) => {
            const fieldList = sortList.map((item) => item.field);

            if (new Set(fieldList).size !== fieldList.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "排序欄位不可重複",
                });
            }
        })
        .optional(),
    page: z.int().min(1).default(1),
    pageSize: z.int().min(1).max(100).default(30),
});

export type ConceptQuery = z.infer<typeof ConceptQuerySchema>;

export const RequestSchema = ConceptQuerySchema;

export const ConceptSchema = z.object({
    id: z.uuid(),
    stateId: z.uuid(),
    name: z.string(),
    description: z.string().nullable(),
    metadata: JsonValueSchema,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});
export const ResponseSchema = z.object({
    conceptList: ConceptSchema.array(),
    pagination: PaginationSchema,
});
