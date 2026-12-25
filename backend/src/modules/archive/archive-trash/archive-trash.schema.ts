import { z } from "@hono/zod-openapi";

import { ArchiveModelSchema } from "#app/generated/zod/schemas/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import {
    PaginationQuerySchema,
    PaginationSchema,
} from "#app/shared/schema/index.js";

export const QueryArchiveTrashTypeSchema = z.enum(["TRASH", "TRASH_CHILDREN"]);

export const ConceptItemSchema = z.object({
    conceptId: z.uuid(),
    type: z.string().nullable(),
});

export const ConceptListSchema = ConceptItemSchema.array();

export const ArchiveTrashItemSchema = z.object({
    archive: ArchiveModelSchema,
    currentFileId: z.uuid().nullable(),
    conceptList: ConceptListSchema,
});

export const ArchiveDeletionSummarySchema = z.object({
    id: z.uuid(),
    parent: ArchiveParentSchema,
    deletedAt: z.coerce.date(),

    // 使用者當初選取的直接 Archive。
    selectedArchiveList: ArchiveTrashItemSchema.array(),

    // 本次 Deletion 涉及的 Archive 數量。
    affectedArchiveCount: z.int().nonnegative(),
});

export const QueryArchiveTrashSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal(QueryArchiveTrashTypeSchema.enum.TRASH),
        ...PaginationQuerySchema.shape,
    }),
    z.object({
        type: z.literal(QueryArchiveTrashTypeSchema.enum.TRASH_CHILDREN),
        deletionId: z.uuid(),
        parentId: z.uuid(),
        ...PaginationQuerySchema.shape,
    }),
]);

export type TrashChildrenQuery = Extract<
    z.infer<typeof QueryArchiveTrashSchema>,
    {
        type: typeof QueryArchiveTrashTypeSchema.enum.TRASH_CHILDREN;
    }
>;

export const RequestSchema = QueryArchiveTrashSchema;

export const ResponseSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal(QueryArchiveTrashTypeSchema.enum.TRASH),
        deletionList: ArchiveDeletionSummarySchema.array(),
        pagination: PaginationSchema,
    }),
    z.object({
        type: z.literal(QueryArchiveTrashTypeSchema.enum.TRASH_CHILDREN),
        archiveList: ArchiveTrashItemSchema.array(),
        pagination: PaginationSchema,
    }),
]);
