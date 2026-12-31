import { z } from "@hono/zod-openapi";

import {
    ConfirmedImportPlanPayloadSchema,
    ImportPlanPayloadSchema,
} from "./plan.payload.schema.js";

export const planParams = z.object({
    sessionId: z.uuid(),
    planId: z.uuid(),
});

export const planListQuery = z.object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(["DRAFT", "CONFIRMED", "CANCELLED"]).optional(),
});

export const storedPlanPayload = z.union([
    ConfirmedImportPlanPayloadSchema,
    ImportPlanPayloadSchema,
]);

export const planResponse = z.object({
    id: z.uuid(),
    sessionId: z.uuid(),
    status: z.enum(["DRAFT", "CONFIRMED", "CANCELLED"]),
    version: z.number().int().positive(),
    payload: storedPlanPayload,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    confirmedAt: z.iso.datetime().nullable(),
    executionId: z.uuid().nullable(),
});

export const planPageResponse = z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    itemList: planResponse.array(),
});

export const createPlanBody = z.strictObject({
    payload: ImportPlanPayloadSchema,
});

export const updatePlanBody = z.strictObject({
    version: z.number().int().positive(),
    payload: ImportPlanPayloadSchema,
});

export const validationIssueResponse = z.object({
    code: z.string(),
    path: z.string(),
    refList: z.array(z.string()),
});

export const planValidationResponse = z.discriminatedUnion("valid", [
    z.strictObject({ valid: z.literal(true) }),
    z.strictObject({
        valid: z.literal(false),
        issueList: validationIssueResponse.array(),
    }),
]);

export type PlanResponse = z.infer<typeof planResponse>;
