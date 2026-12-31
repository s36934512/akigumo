import { z } from "@hono/zod-openapi";

import { FileStorageStatus } from "#generated/prisma/enums.js";

export const candidateBatchBody = z.strictObject({
    stagingItemIdList: z.uuid().array().min(1).max(500),
});

export const candidateResponse = z.object({
    stagingItemId: z.uuid(),
    fileId: z.uuid(),
    checksum: z.string().regex(/^[a-f0-9]{64}$/),
    size: z.string().regex(/^\d+$/),
    extensionCode: z.string().nullable(),
    mimeType: z.string().nullable(),
    storageStatus: z.enum(FileStorageStatus),
    createdAt: z.iso.datetime(),
    candidateType: z.enum(["REUSE", "RESTORE"]),
});
