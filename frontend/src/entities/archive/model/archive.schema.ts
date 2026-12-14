import type { z } from "zod";

import {
    PostApiV1ArchiveId200Item,
    type PostApiV1ArchiveId200ItemOutput,
} from "#app/shared/api/generated-zod/model";

export const ArchiveSchema = PostApiV1ArchiveId200Item.shape.archive;

export type Archive = z.infer<typeof ArchiveSchema>;

export const ArchiveTypeSchema = ArchiveSchema.shape.type;

export type ArchiveType = z.infer<typeof ArchiveTypeSchema>;

export type ArchiveListItem = Omit<PostApiV1ArchiveId200ItemOutput, "conceptList">;
