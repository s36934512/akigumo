import { z } from "zod";

import { ArchiveQueryPayloadSchema } from "./query/index.js";

export const ArchiveQueryRequestSchema = z.object({
    query: ArchiveQueryPayloadSchema,
});

export type ArchiveQueryRequest = z.output<typeof ArchiveQueryRequestSchema>;
