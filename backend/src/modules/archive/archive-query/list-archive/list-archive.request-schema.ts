import { z } from "zod";

import { ArchiveStructureFilterSchema } from "./list-archive.structure-schema.js";

const ArchiveListSortFieldSchema = z.enum([
    "position",
    "name",
    "createdAt",
    "updatedAt",
]);

const ArchiveListSortDirectionSchema = z.enum(["asc", "desc"]);

export const ArchiveListSortItemSchema = z.object({
    field: ArchiveListSortFieldSchema,
    direction: ArchiveListSortDirectionSchema,
});

export const ArchiveListSortSchema = ArchiveListSortItemSchema.array()
    .default([
        {
            field: "position",
            direction: "asc",
        },
    ])
    .superRefine((sortList, ctx) => {
        const fieldList = sortList.map((item) => item.field);

        if (new Set(fieldList).size !== fieldList.length) {
            ctx.addIssue({
                code: "custom",
                message: "排序欄位不可重複",
            });
        }
    });

export const ArchiveListIncludeSchema = z.object({
    currentFile: z.boolean().default(false),
    conceptList: z.boolean().default(false),
    conceptCount: z.boolean().default(false),
});

export const ListArchiveQuerySchema = ArchiveStructureFilterSchema.extend({
    type: z.literal("LIST_ARCHIVE"),

    includeEquivalent: z.boolean().optional(),
    conceptFilter: z
        .object({
            and: z.uuid().array().optional(),
            or: z.uuid().array().optional(),
            not: z.uuid().array().optional(),
        })
        .optional(),
    search: z.string().trim().default(""),

    sort: ArchiveListSortSchema,

    pageSize: z.int().min(1).max(100).default(30),

    cursor: z.string().nullable().default(null),

    include: ArchiveListIncludeSchema.default({
        currentFile: false,
        conceptList: false,
        conceptCount: false,
    }),
});

export type ListArchiveQuery = z.output<typeof ListArchiveQuerySchema>;

export type ListArchiveQueryInput = z.input<typeof ListArchiveQuerySchema>;
