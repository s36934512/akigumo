import { ArchiveDetailSchema, ArchiveSchema } from "@akigumo/contracts";
import { z } from "zod";
import { ConceptModelSchema } from "#app/generated/zod/schemas/index.js";

export const ArchiveByIdSchema = z.object({
    archiveId: z.uuid(),
});

export const ArchiveConceptSchema = ConceptModelSchema.omit({
    id: true,
    systemMetadata: true,
}).extend({
    conceptId: z.uuid(),
    type: z.string().nullable(),
});

export const ArchiveByIdResponseSchema = ArchiveDetailSchema.extend({
    archive: ArchiveSchema.extend({
        metadata: z
            .json()
            .optional()
            .openapi({
                type: [
                    "string",
                    "number",
                    "boolean",
                    "object",
                    "array",
                    "null",
                ],
                description: "Arbitrary JSON value",
            }),
    }),
    conceptList: ArchiveConceptSchema.array(),
});

export const RequestSchema = ArchiveByIdSchema;

export const ResponseSchema = ArchiveByIdResponseSchema;
