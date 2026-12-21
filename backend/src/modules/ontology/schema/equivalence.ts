import { z } from "zod";

export const EquivalenceSchema = z.object({
    action: z.enum(["add", "remove"]),
    itemList: z
        .array(
            z
                .object({ sourceId: z.uuid(), targetId: z.uuid() })
                .refine((row) => row.sourceId !== row.targetId),
        )
        .min(1)
        .max(1000),
});
