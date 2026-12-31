import { z } from "@hono/zod-openapi";

import { sessionParams } from "#app/modules/staging/index.js";

export const taskParams = sessionParams.extend({ taskId: z.uuid() });
export const taskType = z.enum(["ANALYZE", "EXTRACT"]);
export const taskData = z.object({ itemId: z.uuid(), type: taskType });
export const analysisWorkflowType = "PREPARATION_ANALYSIS";
export const analysisOperation = "ANALYZE_STAGING_FILE";
export const analysisInput = taskData.extend({
    type: z.literal("ANALYZE"),
    sessionId: z.uuid(),
    attemptId: z.uuid(),
});
export type AnalysisInput = z.infer<typeof analysisInput>;

export const extractionWorkflowType = "PREPARATION_EXTRACTION";
export const extractionOperation = "EXTRACT_STAGING_ZIP";
export const extractionInput = taskData.extend({
    type: z.literal("EXTRACT"),
    sessionId: z.uuid(),
    derivationId: z.uuid(),
    attemptId: z.uuid(),
});
export const extractionState = extractionInput.extend({
    workspaceId: z.uuid().nullable(),
    processingId: z.uuid().nullable(),
});
export type ExtractionInput = z.infer<typeof extractionInput>;

export const taskStatus = z.enum([
    "PENDING",
    "RUNNING",
    "CANCELLING",
    "CANCELLED",
    "FAILED",
    "SUCCEEDED",
]);
export const taskResponse = taskData.extend({
    id: z.uuid(),
    required: z.boolean(),
    status: taskStatus,
    lastError: z.string().nullable(),
});
export type TaskParams = z.infer<typeof taskParams>;
