import { z } from "zod";

const ArchiveQueryScopeSchema = z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("ROOT") }),
    z.strictObject({ type: z.literal("PARENT"), parentId: z.uuid() }),
]);

const ArchiveListSortFieldSchema = z.enum([
    "position",
    "name",
    "createdAt",
    "updatedAt",
]);

const ArchiveListSortDirectionSchema = z.enum(["asc", "desc"]);

const ArchiveListSortItemSchema = z.strictObject({
    field: ArchiveListSortFieldSchema,
    direction: ArchiveListSortDirectionSchema,
});

export const ArchiveListSortSchema = ArchiveListSortItemSchema.array()
    .min(1)
    .max(ArchiveListSortFieldSchema.options.length)
    .superRefine((sortList, ctx) => {
        const fieldSet = new Set<string>();

        for (const [index, item] of sortList.entries()) {
            if (fieldSet.has(item.field)) {
                ctx.addIssue({
                    code: "custom",
                    path: [index, "field"],
                    message: "排序欄位不可重複",
                });
            }

            fieldSet.add(item.field);
        }
    })
    .default([
        {
            field: "position",
            direction: "asc",
        },
    ]);

const ArchiveListIncludeSchema = z.strictObject({
    currentFileFormat: z.boolean().default(false),
    currentFile: z.boolean().default(false),
    conceptList: z.boolean().default(false),
    conceptCount: z.boolean().default(false),
});

const ArchiveListConceptFilterSchema = z.strictObject({
    and: z.uuid().array().optional(),
    or: z.uuid().array().optional(),
    not: z.uuid().array().optional(),
});

export const ListArchiveQuerySchema = z.strictObject({
    scope: ArchiveQueryScopeSchema,
    archiveType: z
        .array(z.enum(["ARCHIVE", "FILE_CONTAINER"]))
        .max(2)
        .default([]),
    type: z.literal("LIST_ARCHIVE"),

    includeEquivalent: z.boolean().default(false),

    conceptFilter: ArchiveListConceptFilterSchema.optional(),

    search: z.string().trim().default(""),

    sort: ArchiveListSortSchema,

    pageSize: z.int().min(1).max(100).default(30),

    cursor: z.string().min(1).nullable().default(null),

    include: ArchiveListIncludeSchema.default({
        currentFile: false,
        currentFileFormat: false,
        conceptList: false,
        conceptCount: false,
    }),
});

export type ListArchiveQuery = z.output<typeof ListArchiveQuerySchema>;
