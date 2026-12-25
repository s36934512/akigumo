import { z } from "zod";

export const WorkflowStatusSchema = z.object({
    status: z.enum(["PENDING", "SUCCESS", "FAILED"]),
});

export type WorkflowStatus = z.infer<typeof WorkflowStatusSchema>["status"];
