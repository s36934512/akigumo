import { z } from "@hono/zod-openapi";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import {
    JsonValueSchema,
    WorkflowResponseSchema,
} from "#app/shared/schema/index.js";
import { resolveFileProcessingStrategy } from "../../archive-integration/core/strategy.js";
import {
    CompressionSchema,
    UploadOperationSchema,
} from "../../schema/upload.js";

export const IntentFileSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    size: z.int().nonnegative(),
    metadata: JsonValueSchema.optional(),
});

export const ArchiveUploadFinishedSchema = z.object({
    fileId: z.uuid(),
    uploadId: z.string(),
});

export const RequestSchema = z
    .object({
        parent: ArchiveParentSchema,
        operation: UploadOperationSchema.optional(),
        compression: CompressionSchema.optional(),
        fileList: IntentFileSchema.array().min(1),
    })
    .refine(({ parent, operation, compression, fileList }) => {
        if (new Set(fileList.map((f) => f.id)).size !== fileList.length)
            return false;
        if (parent.type === "ROOT") return !operation && !compression;
        if (
            !operation ||
            fileList.some(
                (f) => !f.name.trim() || !f.size || f.size > 10 * 1024 ** 3,
            )
        )
            return false;
        if (operation === "NEW_VERSION")
            return !compression && fileList.length === 1;
        if (operation === "IMPORT_WORK") return !compression;
        const extensionList = fileList
            .map((f) =>
                f.name.includes(".")
                    ? (f.name.split(".").pop()?.toLowerCase() ?? "")
                    : "",
            )
            .filter(
                (ext) => resolveFileProcessingStrategy(ext).shouldUncompress,
            );
        return (
            (!extensionList.length || !!compression) &&
            (compression !== "EXTRACT" ||
                extensionList.every((ext) => ["zip", "rar"].includes(ext)))
        );
    }, "無效的上傳操作或壓縮檔處理方式");

export const ResponseSchema = WorkflowResponseSchema.extend({
    planId: z.uuid(),
});
