import { z } from "zod";

export const QueryScopeSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("ROOT"),
    }),
    z.object({
        type: z.literal("PARENT"),
        parentId: z.uuid(),
    }),
]);

export const ArchiveOrderListQuerySchema = z.object({
    scope: QueryScopeSchema,
});

export type ArchiveOrderListQuery = z.infer<typeof ArchiveOrderListQuerySchema>;

export const RequestSchema = ArchiveOrderListQuerySchema;

export const ResponseSchema = z.object({
    orderedChildIdList: z.array(z.uuid()),
});

export type OrderListQuery = z.infer<typeof RequestSchema>;
