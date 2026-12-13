import { z } from "zod";

import { ListArchiveResponseSchema } from "./list-archive.js";

export const ArchiveQueryResponseSchema = z.discriminatedUnion("type", [
    ListArchiveResponseSchema,
]);

export type ArchiveQueryResponse = z.output<typeof ArchiveQueryResponseSchema>;
