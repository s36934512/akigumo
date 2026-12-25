import { WorkflowResponseSchema } from "#app/shared/schema/index.js";
import { ArchiveConceptRemoveSchema } from "../remove/remove.schema.js";

export const RequestBatchSchema = ArchiveConceptRemoveSchema.array().min(1);
export const ResponseSchema = WorkflowResponseSchema;
