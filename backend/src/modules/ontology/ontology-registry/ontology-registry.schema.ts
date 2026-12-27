import { ConceptRegistryOpenapiSchema } from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const OntologyRegistrySchema = ConceptRegistryOpenapiSchema.array();

export const RequestSchema = OntologyRegistrySchema;

export const ResponseSchema = WorkflowResponseSchema;
