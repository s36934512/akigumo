import type { z } from "zod";

import {
    PostApiV1ArchiveId200Item,
    type PostApiV1ArchiveId200ItemOutput,
    PostApiV1ArchiveQueryBody,
} from "#app/shared/api/generated-zod/model";

export const ArchiveSchema = PostApiV1ArchiveId200Item.shape.archive;

export type Archive = z.infer<typeof ArchiveSchema>;

export const ArchiveTypeSchema = ArchiveSchema.shape.type;

export type ArchiveType = z.infer<typeof ArchiveTypeSchema>;

export const ArchiveSortSchema =
    PostApiV1ArchiveQueryBody.shape.query.shape.sort;
export type ArchiveSortList = z.output<typeof ArchiveSortSchema>;

export const ARCHIVE_SORT_FIELDS =
    ArchiveSortSchema.unwrap().element.shape.field.options;
export type ArchiveSortField = (typeof ARCHIVE_SORT_FIELDS)[number];

export type ArchiveListItem = Omit<
    PostApiV1ArchiveId200ItemOutput,
    "conceptList"
>;
export type ArchiveFileFormat = NonNullable<
    ArchiveListItem["currentFileFormat"]
>;
