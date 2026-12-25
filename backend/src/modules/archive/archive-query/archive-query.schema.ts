import { z } from "zod";

import { ListArchiveQuerySchema } from "./list-archive/list-archive.request-schema.js";
import { ListArchiveResponseSchema } from "./list-archive/list-archive.response-schema.js";

export const ArchiveQueryPayloadSchema = z.discriminatedUnion("type", [
    ListArchiveQuerySchema,
]);

export type ArchiveQueryPayload = z.output<typeof ArchiveQueryPayloadSchema>;

export const ArchiveQueryRequestSchema = z.object({
    query: ArchiveQueryPayloadSchema,
});

export type ArchiveQueryRequest = z.output<typeof ArchiveQueryRequestSchema>;

export const ArchiveQueryResponseSchema = z.discriminatedUnion("type", [
    ListArchiveResponseSchema,
]);

export type ArchiveQueryResponse = z.output<typeof ArchiveQueryResponseSchema>;
