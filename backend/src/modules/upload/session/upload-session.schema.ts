import { z } from "@hono/zod-openapi";

import { UploadSessionStatusSchema } from "#app/generated/zod/schemas/index.js";

export const sessionParams = z.object({ sessionId: z.uuid() });

export const sessionResponse = z.object({
    id: z.uuid(),
    status: UploadSessionStatusSchema,
    createdAt: z.iso.datetime(),
    lastActivityAt: z.iso.datetime(),
    expiresAt: z.iso.datetime(),
    closedAt: z.iso.datetime().nullable(),
});

export const sessionListQuery = z.object({
    page: z.int().positive().default(1),
    pageSize: z.int().positive().max(100).default(20),
    status: UploadSessionStatusSchema.optional(),
});

export const sessionDetailResponse = sessionResponse.extend({
    uploadItemCount: z.int().nonnegative(),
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
    resourceProtected: z.boolean(),
});

export const sessionPageResponse = z.object({
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
    itemList: sessionResponse.array(),
});
