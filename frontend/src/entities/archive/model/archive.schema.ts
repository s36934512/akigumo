import { z } from "zod";

import {
    PostApiV1ArchiveId200Item,
    type PostApiV1ArchiveTrashQueryBody,
} from "#app/shared/api/generated-zod/model";

export const ArchiveSchema = PostApiV1ArchiveId200Item.shape.archive;

export type Archive = z.infer<typeof ArchiveSchema>;

export const ArchiveTypeSchema = ArchiveSchema.shape.type;

export type ArchiveType = z.infer<typeof ArchiveTypeSchema>;

export const ArchivePreviewItemSchema = z.object({
    archive: ArchiveSchema.pick({
        id: true,
        name: true,
    }),
    currentFileId: z.uuid().nullable(),
});

export type ArchivePreviewItem = z.infer<typeof ArchivePreviewItemSchema>;

export type ArchiveTrashQuery = Extract<
    PostApiV1ArchiveTrashQueryBody,
    { type: "TRASH" }
>;

export type ArchiveTrashInfiniteQuery = Extract<
    PostApiV1ArchiveTrashQueryBody,
    { type: "TRASH" }
>;

export type ArchiveTrashChildrenQuery = Extract<
    PostApiV1ArchiveTrashQueryBody,
    { type: "TRASH_CHILDREN" }
>;

export type ArchiveTrashChildrenInfiniteQuery = Omit<
    ArchiveTrashChildrenQuery,
    "page"
>;
