import { z } from "zod";

const SseEventBaseSchema = z.object({
    timestamp: z.number().int().nonnegative(),
});

export const ArchiveChangedEventSchema = SseEventBaseSchema.extend({
    type: z.literal("ARCHIVE_CHANGED"),
    payload: z.object({
        id: z.uuid(),
        upload: z
            .object({ fileId: z.uuid(), succeeded: z.boolean() })
            .optional(),
    }),
});

export const ArchiveDeletedEventSchema = SseEventBaseSchema.extend({
    type: z.literal("ARCHIVE_DELETED"),
    payload: z.object({
        id: z.uuid(),
    }),
});

export const ConceptDeletedEventSchema = SseEventBaseSchema.extend({
    type: z.literal("CONCEPT_DELETED"),
    payload: z.object({
        id: z.uuid(),
    }),
});

export const AssociationChangeSchema = z.object({
    archiveIdList: z.uuid().array(),
    conceptIdList: z.uuid().array(),
});

export const GraphChangedEventSchema = SseEventBaseSchema.extend({
    type: z.literal("GRAPH_CHANGED"),
    payload: z.object({
        equivalence: z.uuid().array().optional(),
        association: AssociationChangeSchema.extend({
            workflowId: z.uuid(),
        }).optional(),
    }),
});

export const SseEventSchema = z.discriminatedUnion("type", [
    ArchiveChangedEventSchema,
    ArchiveDeletedEventSchema,
    ConceptDeletedEventSchema,
    GraphChangedEventSchema,
]);

export type SseEvent = z.infer<typeof SseEventSchema>;
