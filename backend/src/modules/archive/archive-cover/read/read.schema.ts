import { z } from "zod";

export const image = z.object({
    containerId: z.uuid(),
    fileId: z.uuid(),
    name: z.string(),
});
