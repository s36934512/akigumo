import { z } from "zod";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

export const ArchiveOrderListQuerySchema = z.object({
    parent: ArchiveParentSchema,
});

export type ArchiveOrderListQuery = z.infer<typeof ArchiveOrderListQuerySchema>;

export const RequestSchema = ArchiveOrderListQuerySchema;

export const ResponseSchema = z.object({
    collectionRevision: z.string().regex(/^\d+$/),
    orderedChildIdList: z.uuid().array(),
});
