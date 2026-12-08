import { ArchiveDetailSchema, ArchiveSchema } from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveByIdSchema = z.object({
    archiveId: z.uuid(),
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
});

export const RequestSchema = ArchiveByIdSchema;

export const ResponseSchema = ArchiveByIdResponseSchema;
