import { z } from "zod";
import { UploadTargetSchema } from "../../../schema/upload.js";

export const PLAN_TYPE = "ARCHIVE_UPLOAD_PLAN_V1";
export const PlanStatus = z.enum([
    "PREPARING",
    "READY",
    "EXECUTING",
    "COMPLETED",
    "FAILED",
    "CANCELLED",
    "EXPIRED",
]);
export const FileInfo = z.object({
    id: z.uuid(),
    name: z.string(),
    size: z.number(),
    mimeType: z.string().nullable(),
    checksum: z.string().nullable(),
});
export const PlanItem = FileInfo.extend({
    path: z.string(),
    extension: z.string().nullable(),
    sourceId: z.uuid().nullable(),
    action: z.enum([
        "CREATE_WORK",
        "CREATE_FILE_CONTAINER",
        "APPEND_FILE_VERSION",
    ]),
    sourceOnly: z.boolean().optional(),
    workId: z.uuid().optional(),
    workName: z.string().optional(),
    sameName: z.boolean(),
    sameContent: z.boolean(),
    result: z.enum(["SKIP", "PENDING", "SUCCESS", "FAILED"]).optional(),
    error: z.string().optional(),
});
export type Item = z.infer<typeof PlanItem>;
export const PlanData = z.object({
    target: UploadTargetSchema.optional(),
    expiresAt: z.number(),
    uploadList: z.array(
        z.object({
            token: z.uuid(),
            id: z.uuid(),
            name: z.string(),
            size: z.number(),
            path: z.string(),
            uploadId: z
                .string()
                .regex(/^[a-zA-Z0-9_-]+$/)
                .optional(),
            done: z.boolean(),
        }),
    ),
    itemList: PlanItem.array(),
    current: FileInfo.nullable(),
    metadataMap: z
        .record(z.uuid(), z.record(z.string(), z.json().optional()))
        .optional(),
    revision: z.string().optional(),
    displayId: z.uuid().nullable().optional(),
    stamp: z.string().optional(),
    runId: z.uuid().optional(),
    selectedIdList: z.uuid().array().optional(),
    retryable: z.boolean().optional(),
    cleaned: z.boolean().optional(),
    parsed: z.number().optional(),
});
export type Plan = z.infer<typeof PlanData>;
export const PlanRequest = z
    .strictObject({
        planId: z.uuid(),
        command: z.enum(["READ", "CONFIRM", "CANCEL", "RETRY"]),
        selectedIdList: z.uuid().array().max(10000).optional(),
    })
    .refine(
        (x) => (x.command === "CONFIRM") === (x.selectedIdList !== undefined),
    );
export const PlanResponse = z.object({
    planId: z.uuid(),
    status: PlanStatus,
    expiresAt: z.number(),
    target: UploadTargetSchema.optional(),
    uploaded: z.number(),
    total: z.number(),
    parsed: z.number(),
    itemList: PlanItem.array(),
    current: FileInfo.nullable(),
    error: z.string().nullable(),
    retryable: z.boolean(),
});
