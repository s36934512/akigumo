import { z } from "zod";

import { ConceptModelSchema } from "#app/generated/zod/schemas/index.js";

const ISODateSchema = z.date().transform((date) => date.toISOString());

export const ConceptSearchDocumentSchema = z
    .object(
        ConceptModelSchema.pick({
            id: true,
            name: true,
            description: true,
            createdAt: true,
            updatedAt: true,
        }).shape,
    )
    .extend({
        createdAt: ISODateSchema,
        updatedAt: ISODateSchema,
    });

export type ConceptSearchSource = z.input<typeof ConceptSearchDocumentSchema>;

export type ConceptSearchDocument = z.output<
    typeof ConceptSearchDocumentSchema
>;

export function toConceptSearchDocument(
    concept: ConceptSearchSource,
): ConceptSearchDocument {
    return ConceptSearchDocumentSchema.parse(concept);
}
