import { z } from "zod";

import { ArchiveCollectionItemSchema } from "../model/index.js";

export const ArchiveQueryResponseSchema = z.object({
    archiveList: z.array(ArchiveCollectionItemSchema),
    pagination: z.object({
        page: z.int(),
        pageSize: z.int(),
        total: z.int(),
        totalPage: z.int(),
        hasNextPage: z.boolean(),
    }),
});
