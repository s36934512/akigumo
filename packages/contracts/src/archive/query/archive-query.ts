import { z } from "zod";

import { PaginationSchema } from "../../common/index.js";
import { ArchiveCollectionItemSchema } from "../model/index.js";

export const ArchiveQueryResponseSchema = z.object({
    archiveList: z.array(ArchiveCollectionItemSchema),
    pagination: PaginationSchema,
});
