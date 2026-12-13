import { z } from "zod";

import { ArchiveModelSchema, ArchiveTypeSchema } from "#app/generated/zod/schemas/index.js";
import {
    
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";





import { PaginationSchema } from "#app/shared/schema/index.js";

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

export const ArchivePlacementSchema = z.object({
    parent: ArchiveParentSchema,
    position: z.string(),

    deletionId: z.uuid().nullable(),
    deletedAt: z.date().nullable(),
});

export const ArchiveCollectionItemSchema = z.object({
    archive: ArchiveModelSchema,
    placement: ArchivePlacementSchema,

    currentFileId: z.uuid().nullable().optional(),
    conceptList: z
        .object({
            conceptId: z.uuid(),
            type: z.string().nullable(),
        })
        .array()
        .optional(),

    conceptCount: z.int().nonnegative().optional(),
});

export const ArchiveQuerySchema = z.object({
    scope: QueryScopeSchema,
    showDeleted: z.boolean().default(false),
    search: z.string().trim().default(""),
    archiveType: ArchiveTypeSchema.array().default([]),
    sort: SortSchema.array()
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
    include: IncludeSchema.default({
        currentFile: false,
        conceptList: false,
        conceptCount: false,
    }),
});
export type ArchiveQuery = z.infer<typeof ArchiveQuerySchema>;

export const RequestSchema = ArchiveQuerySchema;

export const ArchiveQueryResponseSchema = z.object({
    archiveList: ArchiveCollectionItemSchema.array(),
    pagination: PaginationSchema,
});

export const ResponseSchema = ArchiveQueryResponseSchema;

export type ArchiveQueryResponse = z.infer<typeof ResponseSchema>;
