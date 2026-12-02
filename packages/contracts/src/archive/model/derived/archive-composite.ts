import { z } from "zod";

import { ArchiveTypeSchema } from "../../archive-enum.js";
import { ArchiveSchema } from "../archive.js";

export const CompositeArchiveSchema = ArchiveSchema.extend({
    childArchiveCount: z.number().int().nonnegative(),
    descendantFileContainerCount: z.number().int().nonnegative(),
});

export const WorkSchema = CompositeArchiveSchema.extend({
    type: z.literal(ArchiveTypeSchema.enum.WORK),
});

export const SeriesSchema = CompositeArchiveSchema.extend({
    type: z.literal(ArchiveTypeSchema.enum.SERIES),
});

export const CollectionSchema = CompositeArchiveSchema.extend({
    type: z.literal(ArchiveTypeSchema.enum.COLLECTION),
});

export const FileContainerSchema = ArchiveSchema.extend({
    type: z.literal(ArchiveTypeSchema.enum.FILE_CONTAINER),
});

export const TypedCompositeArchiveSchema = z.discriminatedUnion("type", [
    WorkSchema,
    SeriesSchema,
    CollectionSchema,
    FileContainerSchema,
]);

export type CompositeArchive = z.infer<typeof CompositeArchiveSchema>;
export type Work = z.infer<typeof WorkSchema>;
export type Series = z.infer<typeof SeriesSchema>;
export type Collection = z.infer<typeof CollectionSchema>;
export type FileContainer = z.infer<typeof FileContainerSchema>;
export type TypedCompositeArchive = z.infer<typeof TypedCompositeArchiveSchema>;
