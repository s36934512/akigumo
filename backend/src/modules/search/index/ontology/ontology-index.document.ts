import { z } from "zod";

const ISODateSchema = z.date().transform((date) => date.toISOString());

export const ConceptSearchDocumentSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    description: z.string().nullable(),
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
