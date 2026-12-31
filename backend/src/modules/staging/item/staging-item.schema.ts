import { z } from "@hono/zod-openapi";

import {
    StagingItemOriginSchema,
    StagingItemStatusSchema,
    StagingItemTypeSchema,
} from "#app/generated/zod/schemas/index.js";
import { sanitize } from "#app/infrastructure/storage/paths.js";
import { JsonValueSchema } from "#app/shared/schema/index.js";

import { sessionParams } from "../session/staging-session.schema.js";

export const itemParams = sessionParams.extend({ itemId: z.uuid() });

export const createItemBody = z.strictObject({
    type: StagingItemTypeSchema,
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

export const updateItemBody = createItemBody
    .pick({
        name: true,
        parentId: true,
    })
    .partial()
    .refine(
        (input) => input.name !== undefined || input.parentId !== undefined,
    );

export type UpdateItemInput = z.infer<typeof updateItemBody>;

export const itemResponse = z.object({
    id: z.uuid(),
    sessionId: z.uuid(),
    parentId: z.uuid().nullable(),
    derivationId: z.uuid().nullable(),
    derivation: z
        .object({
            sourceItemId: z.uuid(),
            sourceName: z.string(),
        })
        .nullable(),
    checksum: z.string().nullable(),
    extensionCode: z.string().nullable(),
    mimeType: z.string().nullable(),
    metadata: JsonValueSchema,
    name: z.string(),
    type: createItemBody.shape.type,
    origin: StagingItemOriginSchema,
    status: StagingItemStatusSchema,
    size: z.string().regex(/^\d+$/).nullable(),
    createdAt: z.iso.datetime(),
});

export const itemPageQuery = z.object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const itemPageResponse = z.object({
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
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
