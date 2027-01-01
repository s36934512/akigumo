import { z } from "zod";

export const IMPORT_OPERATION_PROGRESS_TYPE = "IMPORT_EXECUTION_OPERATION";
export const IMPORT_EXECUTION_STEP = "IMPORT_EXECUTION_STEP";
export const IMPORT_GRAPH_FINISH = "IMPORT_GRAPH_FINISH";

export const operationStatusSchema = z.enum([
    "PENDING",
    "RUNNING",
    "SUCCEEDED",
    "FAILED",
]);

export const progressSchema = z.strictObject({
    attemptCount: z.int().nonnegative(),
    result: z.json(),
    error: z.string().nullable(),
    startedAt: z.iso.datetime().nullable(),
    finishedAt: z.iso.datetime().nullable(),
    processingId: z.uuid().nullable(),
});

export const stepSchema = z.strictObject({
    executionId: z.uuid(),
    index: z.int().nonnegative(),
});

export const publicationKeySchema = z.strictObject({
    executionId: z.uuid(),
    operationId: z.uuid(),
});

export const publicationResultSchema = z.strictObject({
    operationId: z.uuid(),
    revision: z.string().regex(/^\d+$/),
    archiveIdList: z.array(z.uuid()),
    placementIdList: z.array(z.uuid()),
    contentVersionList: z
        .array(
            z.strictObject({
                archiveId: z.uuid(),
                validFromRevision: z.string().regex(/^\d+$/),
                placementId: z.uuid().nullable(),
            }),
        )
        .optional(),
});

export const finishSchema = publicationKeySchema.extend({
    outcome: z.discriminatedUnion("status", [
        z.strictObject({
            status: z.literal("SUCCEEDED"),
            result: publicationResultSchema,
        }),
        z.strictObject({
            status: z.literal("FAILED"),
            error: z.string(),
        }),
    ]),
});

export const stepResultSchema = z.discriminatedUnion("status", [
    z.strictObject({
        status: z.literal("PUBLISH"),
        key: publicationKeySchema,
    }),
    z.strictObject({
        status: z.literal("CONTINUE"),
        next: stepSchema,
    }),
    z.strictObject({
        status: z.literal("SUCCEEDED"),
    }),
    z.strictObject({
        status: z.literal("CANCELLED"),
    }),
    z.strictObject({
        status: z.literal("FAILED"),
        error: z.string(),
    }),
]);

export type OperationStatus = z.infer<typeof operationStatusSchema>;
export type OperationProgress = z.infer<typeof progressSchema>;
export type ExecutionStep = z.infer<typeof stepSchema>;
export type StepResult = z.infer<typeof stepResultSchema>;
export type PublicationResult = z.infer<typeof publicationResultSchema>;
