import { z } from "zod";

import {
    type PostApiV1ArchiveTrashQueryBody,
    PostApiV1Id200,
} from "#app/shared/api/generated-zod/model";

export const ArchiveSchema = PostApiV1Id200.shape.archive;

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
