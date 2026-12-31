import { z } from "@hono/zod-openapi";

import { StagingSessionStatusSchema } from "#app/generated/zod/schemas/index.js";

export const sessionParams = z.object({
    sessionId: z.uuid(),
});

export const sessionListQuery = z.object({
    page: z.int().positive().default(1),
    pageSize: z.int().positive().max(100).default(20),
    status: StagingSessionStatusSchema.optional(),
});

export const sessionResponse = z.object({
    id: z.uuid(),
    status: StagingSessionStatusSchema,
    createdAt: z.iso.datetime(),
    lastActivityAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
    closedAt: z.iso.datetime().nullable(),
    cleanedAt: z.iso.datetime().nullable(),
});

export const sessionSummarySchema = z.object({
    planCount: z.int().nonnegative(),
    preparationStatus: z.enum([
        "NONE",
        "PENDING",
        "RUNNING",
        "CANCELLING",
        "FAILED",
        "SUCCEEDED",
        "CANCELLED",
    ]),
    currentExecution: z
        .object({
            id: z.uuid(),
            planId: z.uuid(),
            status: z.enum([
                "PENDING",
                "RUNNING",
                "FAILED",
                "SUCCEEDED",
                "CANCEL_REQUESTED",
                "CANCELLED",
            ]),
            workflowId: z.uuid(),
        })
        .nullable(),
});

export type SessionSummary = z.infer<typeof sessionSummarySchema>;

export const sessionDetailResponse = sessionResponse.extend({
    ...sessionSummarySchema.shape,
    resourceProtected: z.boolean(),
    itemCount: z.int().nonnegative(),
});

export const sessionPageResponse = z.object({
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
    itemList: sessionResponse.array(),
});
