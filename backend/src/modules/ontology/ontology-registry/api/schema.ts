import {
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";

export const OntologyRegistrySchema = ConceptRegistrySchema.array();

export const RequestSchema = OntologyRegistrySchema;

export const ResponseSchema = WorkflowResponseSchema;
