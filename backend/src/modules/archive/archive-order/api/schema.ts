import { ArchiveParentSchema } from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveOrderListQuerySchema = z.object({
    parent: ArchiveParentSchema,
});

export type ArchiveOrderListQuery = z.infer<typeof ArchiveOrderListQuerySchema>;

export const RequestSchema = ArchiveOrderListQuerySchema;

export const ResponseSchema = z.object({
    orderedChildIdList: z.array(z.uuid()),
});
