import { z } from "@hono/zod-openapi";

export const ArchiveUploadFinishedSchema = z.object({
    fileId: z.uuid(),
    uploadId: z.string(),
});
