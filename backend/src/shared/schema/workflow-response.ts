import { z } from "zod";

export const WorkflowResponseSchema = z.object({
    workflowId: z.uuid(),
});
