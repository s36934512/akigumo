import { WorkflowResponseSchema } from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const OntologyDeleteSchema = z.object({
    id: z.uuid().array().min(1),
});

export const RequestSchema = OntologyDeleteSchema;

export const ResponseSchema = WorkflowResponseSchema;
