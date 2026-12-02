import { ArchiveCollectionItemSchema, ArchiveSchema } from "@akigumo/contracts";

import { z } from "zod";

export const QueryScopeSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("ROOT"),
    }),
    z.object({
        type: z.literal("PARENT"),
        parentId: z.uuid(),
    }),
]);

const SortFieldSchema = z.enum(["position", "name", "createdAt", "updatedAt"]);

const SortDirectionSchema = z.enum(["asc", "desc"]);

export const SortSchema = z.object({
    field: SortFieldSchema,
    direction: SortDirectionSchema,
});

export const IncludeSchema = z.object({
    currentFile: z.boolean().default(false),
    conceptList: z.boolean().default(false),
    conceptCount: z.boolean().default(false),
});

export const ArchiveQuerySchema = z.object({
    scope: QueryScopeSchema,
    showDeleted: z.boolean().default(false),
    search: z.string().trim().default(""),
    archiveType: z
        .array(z.enum(["WORK", "SERIES", "COLLECTION", "FILE_CONTAINER"]))
        .default([]),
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
    include: IncludeSchema.prefault({}),
});
export type ArchiveQuery = z.infer<typeof ArchiveQuerySchema>;

export const RequestSchema = ArchiveQuerySchema;

const ArchiveCollectionItemOpenAPISchema = ArchiveCollectionItemSchema.extend({
    archive: ArchiveSchema.extend({
        metadata: z.unknown(),
    }),
});

export const ResponseSchema = z.object({
    archiveList: ArchiveCollectionItemOpenAPISchema.array(),
    pagination: z.object({
        page: z.int(),
        pageSize: z.int(),
        total: z.int(),
        totalPage: z.int(),
        hasNextPage: z.boolean(),
    }),
});

export type ArchiveQueryResponse = z.infer<typeof ResponseSchema>;
