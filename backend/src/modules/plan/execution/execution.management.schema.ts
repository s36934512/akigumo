import { z } from "@hono/zod-openapi";
import { JsonValueSchema } from "#app/shared/schema/index.js";

export const executionParams = z.object({
    sessionId: z.uuid(),
    executionId: z.uuid(),
});

export const executionResponse = z.object({
    id: z.uuid(),
    planId: z.uuid(),
    workflowId: z.uuid(),
    status: z.enum([
        "PENDING",
        "RUNNING",
        "FAILED",
        "SUCCEEDED",
        "CANCEL_REQUESTED",
        "CANCELLED",
    ]),
    createdAt: z.iso.datetime(),
    startedAt: z.iso.datetime().nullable(),
    finishedAt: z.iso.datetime().nullable(),
});

export const operationResponse = z.object({
    operationId: z.uuid(),
    type: z.string(),
    status: z.enum(["PENDING", "RUNNING", "FAILED", "SUCCEEDED"]),
    attemptCount: z.number().int().nonnegative(),
    startedAt: z.iso.datetime().nullable(),
    finishedAt: z.iso.datetime().nullable(),
    result: JsonValueSchema,
    error: z.string().nullable(),
});

export const executionProgressResponse = z.object({
    execution: executionResponse,
    operationCount: z.number().int().nonnegative(),
    completedCount: z.number().int().nonnegative(),
    failedCount: z.number().int().nonnegative(),
    pendingCount: z.number().int().nonnegative(),
    runningCount: z.number().int().nonnegative(),
    operations: operationResponse.array(),
});
