import { z } from "zod";

import {
    ArchiveConceptReferenceSchema,
    ArchiveFileFormatSchema,
    ArchiveSchema,
} from "#app/modules/archive/schema/index.js";

import { ConceptSchema } from "../../ontology/ontology-query/ontology-query.schema.js";

export const ArchiveByIdSchema = z.strictObject({
    archiveId: z.uuid().toLowerCase(),
});

export type ArchiveById = z.infer<typeof ArchiveByIdSchema>;

export const ArchiveByIdResponseSchema = z.object({
    stateId: z.uuid(),

    archive: ArchiveSchema,

    currentFileId: z.uuid().nullable(),
    currentFileFormat: ArchiveFileFormatSchema.nullable(),

    versionList: z
        .object({
            fileId: z.uuid(),
            name: z.string().nullable(),
            current: z.boolean(),
        })
        .array()
        .optional(),

    conceptList: ArchiveConceptReferenceSchema.extend({
        concept: ConceptSchema,
    }).array(),
});

export const RequestSchema = ArchiveByIdSchema;

export const RequestBatchSchema = ArchiveByIdSchema.array()
    .min(1)
    .refine(
        (list) =>
            new Set(list.map(({ archiveId }) => archiveId)).size ===
            list.length,
        {
            message: "Archive ID 不可重複",
        },
    );

export const ResponseSchema = ArchiveByIdResponseSchema.array();
