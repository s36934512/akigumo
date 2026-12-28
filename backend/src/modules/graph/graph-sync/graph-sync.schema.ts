import { z } from "zod";

export const GraphSyncSchema = z.object({
    taskName: z.string(),
    payload: z.unknown(),
});
