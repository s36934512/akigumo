import { z } from "zod";

import { ArchiveModelSchema } from "#app/generated/zod/schemas/index.js";

const ISODateSchema = z.date().transform((date) => date.toISOString());

export const ArchiveSearchDocumentSchema = z
    .object(
        ArchiveModelSchema.pick({
            id: true,
            name: true,
            description: true,
            type: true,
            createdAt: true,
            updatedAt: true,
        }).shape,
    )
    .extend({
        createdAt: ISODateSchema,
        updatedAt: ISODateSchema,
    });

export type ArchiveSearchSource = z.input<typeof ArchiveSearchDocumentSchema>;

export type ArchiveSearchDocument = z.output<
    typeof ArchiveSearchDocumentSchema
>;

export function toArchiveSearchDocument(
    archive: ArchiveSearchSource,
): ArchiveSearchDocument {
    return ArchiveSearchDocumentSchema.parse(archive);
}
