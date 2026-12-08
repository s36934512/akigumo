import {
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveConceptSchema = z.object({
    archiveId: z.uuid(),
    conceptIdList: z.uuid().array(),
    newConceptList: ConceptRegistrySchema.array(),
});

export type ArchiveConcept = z.infer<typeof ArchiveConceptSchema>;

export const RequestSchema = ArchiveConceptSchema.array();

export const ResponseSchema = WorkflowResponseSchema;
