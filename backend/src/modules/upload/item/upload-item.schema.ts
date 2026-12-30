import { z } from "@hono/zod-openapi";

import { sanitize } from "#app/infrastructure/storage/paths.js";
import { JsonValueSchema } from "#app/shared/schema/index.js";

import { sessionParams } from "../session/upload-session.schema.js";

export const itemParams = sessionParams.extend({ itemId: z.uuid() });

export const createItemBody = z.strictObject({
    type: z.enum(["FILE", "DIRECTORY"]),
    name: z
        .string()
        .min(1)
        .refine(
            (name) =>
                name.trim().length > 0 &&
                name !== "." &&
                name !== ".." &&
                sanitize(name) === name &&
                !/\p{Cc}/u.test(name),
            "請提供單一合法的檔案或目錄名稱",
        ),
    parentId: z.uuid().nullish(),
});

export type CreateItemInput = z.infer<typeof createItemBody>;

export const itemResponse = z.object({
    id: z.uuid(),
    sessionId: z.uuid(),
    parentId: z.uuid().nullable(),
    sourceItemId: z.uuid().nullable(),
    transferId: z.uuidv4().nullable(),
    checksum: z.string().nullable(),
    extensionCode: z.string().nullable(),
    mimeType: z.string().nullable(),
    metadata: JsonValueSchema,
    name: z.string(),
    type: createItemBody.shape.type,
    origin: z.enum(["UPLOAD", "EXTRACTION"]),
    status: z.enum([
        "PENDING",
        "RECEIVING",
        "PREPARING",
        "READY",
        "FAILED",
        "REMOVED",
    ]),
    size: z.string().regex(/^\d+$/).nullable(),
    createdAt: z.iso.datetime(),
});

export const itemPageQuery = z.object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const itemPageResponse = z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    itemList: itemResponse.array(),
});

export const itemPreviewResponse = z.object({
    id: z.uuid(),
    name: z.string(),
    mimeType: z.string().nullable(),
    size: z.string().regex(/^\d+$/).nullable(),
    checksum: z.string().nullable(),
    status: itemResponse.shape.status,
});
