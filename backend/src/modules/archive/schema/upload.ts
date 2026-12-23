import { z } from "zod";

export const UploadOperationSchema = z.enum([
    "IMPORT_WORK",
    "APPEND_FILES",
    "NEW_VERSION",
]);
export const CompressionSchema = z.enum(["KEEP", "EXTRACT"]);
export const UploadTargetSchema = z.object({
    archiveId: z.uuid(),
    expectedDisplayId: z.uuid().nullable().optional(),
    operation: UploadOperationSchema,
    compression: CompressionSchema.optional(),
});
export type UploadTarget = z.infer<typeof UploadTargetSchema>;
