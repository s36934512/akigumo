import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import { env } from "#app/config/env.js";
import { GraphRevisionSchema } from "#app/modules/graph/graph-revision.js";
import {
    CursorDirectionSchema,
    CursorExpirationSchema,
    CursorQueryHashSchema,
    createCursorCodec,
    isCursorExpired,
} from "#app/shared/cursor/index.js";
import { createValueHash } from "#app/utils/hash.js";

import type { ListArchiveQuery } from "./list-archive.request-schema.js";

const CURSOR_VERSION = 1;
const CURSOR_TTL_MS = 30 * 60 * 1000;

const ArchiveCursorPositionSchema = z.object({
    archiveId: z.uuid(),
    valueList: z.array(z.string().nullable()),
});

const ArchiveCursorPayloadSchema = z.object({
    version: z.literal(CURSOR_VERSION),
    queryHash: CursorQueryHashSchema,
    revision: GraphRevisionSchema,
    direction: CursorDirectionSchema,
    position: ArchiveCursorPositionSchema,
    total: z.int().nonnegative(),
    expiresAt: CursorExpirationSchema,
});

export type ArchiveCursorDirection = z.infer<typeof CursorDirectionSchema>;

export type ArchiveCursorPayload = z.infer<typeof ArchiveCursorPayloadSchema>;

type CreateArchiveCursorInput = Omit<
    ArchiveCursorPayload,
    "version" | "expiresAt"
>;

const archiveCursorCodec = createCursorCodec({
    schema: ArchiveCursorPayloadSchema,
    secret: env.archiveQuery.cursorSecret,
    scope: "archive:list",
});

export function createArchiveQueryHash({
    cursor,
    ...query
}: ListArchiveQuery): string {
    return createValueHash(query);
}

export function encodeArchiveCursor(input: CreateArchiveCursorInput): string {
    return archiveCursorCodec.encode({
        ...input,
        version: CURSOR_VERSION,
        expiresAt: Date.now() + CURSOR_TTL_MS,
    });
}

export function decodeArchiveCursor(
    cursor: string,
    expectedQueryHash: string,
): ArchiveCursorPayload {
    const payload = archiveCursorCodec.decode(cursor);

    if (!payload) {
        throw new HTTPException(400, {
            message: "INVALID_CURSOR",
        });
    }

    if (
        isCursorExpired(payload.expiresAt) ||
        payload.queryHash !== expectedQueryHash
    ) {
        throw new HTTPException(409, {
            message: "CURSOR_STALE",
        });
    }

    return payload;
}
