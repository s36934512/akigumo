import { z } from "zod";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

export const ArchiveOrderListQuerySchema = z.object({
    parent: ArchiveParentSchema,
});

export type ArchiveOrderListQuery = z.infer<typeof ArchiveOrderListQuerySchema>;

export const RequestSchema = ArchiveOrderListQuerySchema;

export const ResponseSchema = z.object({
    orderedChildIdList: z.uuid().array(),
});
