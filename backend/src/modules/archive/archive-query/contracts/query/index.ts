import { z } from "zod";

import { ListArchiveQuerySchema } from "./list-archive.js";

export const ArchiveQueryPayloadSchema = z.discriminatedUnion("type", [
    ListArchiveQuerySchema,
]);

export type ArchiveQueryPayload = z.output<typeof ArchiveQueryPayloadSchema>;
