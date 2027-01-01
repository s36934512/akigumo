import { z } from "zod";

const ISODateSchema = z.date().transform((date) => date.toISOString());

export const ArchiveSearchDocumentSchema = z.object({
    id: z.uuid(),
    type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),
    name: z.string(),
    description: z.string().nullable(),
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
