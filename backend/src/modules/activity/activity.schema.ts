import { z } from "zod";
import {
    ActivitySourceSchema,
    ArchiveImpressionModelSchema,
    ViewingHistoryModelSchema,
    ViewingProgressModelSchema,
} from "#app/generated/zod/schemas/index.js";

export const PageSchema = z.object({
    archiveId: z.uuid().optional(),
    offset: z.int().min(0).max(2147483647).default(0),
    limit: z.int().min(1).max(100).default(30),
});
export const ImpressionQuerySchema = PageSchema.extend({
    source: ActivitySourceSchema.optional(),
});
const archiveFields = {
    archiveName: z.string().nullable(),
    available: z.boolean(),
};
const pageFields = { nextOffset: z.int().nullable() };
export const HistoryPageSchema = z.object({
    ...pageFields,
    itemList: ViewingHistoryModelSchema.extend(archiveFields).array(),
});
export const ImpressionPageSchema = z.object({
    ...pageFields,
    itemList: ArchiveImpressionModelSchema.extend(archiveFields).array(),
});
export const ProgressPageSchema = z.object({
    ...pageFields,
    itemList: ViewingProgressModelSchema.extend(archiveFields).array(),
});

const InstantSchema = z.iso
    .datetime()
    .refine((value) => Date.parse(value) <= Date.now() + 300000);
export const SaveProgressSchema = z
    .object({
        sessionId: z.uuid(),
        archiveId: z.uuid(),
        fileId: z.uuid(),
        sequence: z.int().nonnegative().max(2147483647),
        source: ActivitySourceSchema.optional(),
        startedAt: InstantSchema,
        lastActiveAt: InstantSchema,
        ended: z.boolean(),
        pageIndex: z.int().nonnegative().max(2147483647).nullable(),
        positionMs: z.int().nonnegative().max(2147483647).nullable(),
        completed: z.boolean(),
    })
    .strict()
    .refine(
        (input) =>
            Date.parse(input.startedAt) <= Date.parse(input.lastActiveAt) &&
            (input.pageIndex === null || input.positionMs === null),
    );
export const ImpressionBatchSchema = z.object({
    eventList: z
        .array(
            z.object({
                archiveId: z.uuid(),
                sessionId: z.uuid(),
                source: ActivitySourceSchema,
                context: z.string().trim().min(1).max(400),
                occurredAt: InstantSchema,
            }),
        )
        .min(1)
        .max(100),
});
export const WriteResultSchema = z.object({ count: z.int().nonnegative() });
