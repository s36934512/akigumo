import { z } from "zod";

import {
    ConceptAssociationSchema,
    ConceptRegistryOpenapiSchema,
} from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveConceptSchema = z.object({
    archiveId: z.uuid(),
    ...ConceptAssociationSchema.shape,
});

export type ArchiveConcept = z.infer<typeof ArchiveConceptSchema>;

export const RequestSchema = ArchiveConceptSchema.extend({
    newConceptList: ConceptRegistryOpenapiSchema.array(),
}).array();

export const ResponseSchema = WorkflowResponseSchema;
