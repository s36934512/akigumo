import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import { env } from "#app/config/env.js";

import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import {
    type ArchiveQueryRevision,
    ArchiveQueryRevisionSchema,
} from "./list-archive.revision.js";

const CURSOR_VERSION = 1;
const CURSOR_TTL_MS = 30 * 60 * 1000;

const ArchiveCursorDirectionSchema = z.enum(["NEXT", "PREVIOUS"]);

const ArchiveCursorPositionSchema = z.object({
    archiveId: z.uuid(),
    valueList: z.string().nullable().array(),
});

const ArchiveCursorPayloadSchema = z.object({
    version: z.literal(CURSOR_VERSION),
    queryHash: z.string().length(64),

    revision: ArchiveQueryRevisionSchema,

    direction: ArchiveCursorDirectionSchema,

    position: ArchiveCursorPositionSchema,

    total: z.number().int().nonnegative(),

    expiresAt: z.number().int().positive(),
});

export type ArchiveCursorDirection = z.infer<
    typeof ArchiveCursorDirectionSchema
>;

export type ArchiveCursorPosition = z.infer<typeof ArchiveCursorPositionSchema>;

export type ArchiveCursorPayload = z.infer<typeof ArchiveCursorPayloadSchema>;

type CreateArchiveCursorInput = {
    queryHash: string;
    revision: ArchiveQueryRevision;
    direction: ArchiveCursorDirection;
    position: ArchiveCursorPosition;
    total: number;
};

function signCursorPayload(payload: string): string {
    return createHmac("sha256", env.archiveQuery.cursorSecret)
        .update(payload)
        .digest("base64url");
}

function createInvalidCursorError(): HTTPException {
    return new HTTPException(400, {
        message: "INVALID_CURSOR",
    });
}

function createStaleCursorError(): HTTPException {
    return new HTTPException(409, {
        message: "CURSOR_STALE",
    });
}

/**
 * Query Hash 不包含 cursor。
 *
 * 所有會影響查詢結果或排序的參數都必須包含。
 */
export function createArchiveQueryHash(
    query: ListArchiveQuery,
    expansion?: unknown,
): string {
    const queryFingerprint = {
        conceptFilter: query.conceptFilter,
        includeEquivalent: query.includeEquivalent,
        expansion,
        scope: query.scope,

        showDeleted: query.showDeleted,

        archiveType: [...query.archiveType].sort(),

        search: query.search,

        sort: query.sort,

        pageSize: query.pageSize,

        include: query.include,
    };

    return createHash("sha256")
        .update(JSON.stringify(queryFingerprint))
        .digest("hex");
}

export function encodeArchiveCursor(input: CreateArchiveCursorInput): string {
    const payload: ArchiveCursorPayload = {
        version: CURSOR_VERSION,

        queryHash: input.queryHash,

        revision: input.revision,

        direction: input.direction,

        position: input.position,

        total: input.total,

        expiresAt: Date.now() + CURSOR_TTL_MS,
    };

    const serializedPayload = JSON.stringify(payload);

    const encodedPayload = Buffer.from(serializedPayload, "utf8").toString(
        "base64url",
    );

    const signature = signCursorPayload(encodedPayload);

    return `${encodedPayload}.${signature}`;
}

export function decodeArchiveCursor(
    cursor: string,
    expectedQueryHash: string,
): ArchiveCursorPayload {
    const [encodedPayload, signature, ...extraPart] = cursor.split(".");

    if (!encodedPayload || !signature || extraPart.length > 0) {
        throw createInvalidCursorError();
    }

    const expectedSignature = Buffer.from(
        signCursorPayload(encodedPayload),
        "base64url",
    );

    const actualSignature = Buffer.from(signature, "base64url");

    if (
        actualSignature.toString("base64url") !== signature ||
        expectedSignature.length !== actualSignature.length ||
        !timingSafeEqual(expectedSignature, actualSignature)
    ) {
        throw createInvalidCursorError();
    }

    let parsedPayload: unknown;

    try {
        parsedPayload = JSON.parse(
            Buffer.from(encodedPayload, "base64url").toString("utf8"),
        );
    } catch {
        throw createInvalidCursorError();
    }

    const payloadResult = ArchiveCursorPayloadSchema.safeParse(parsedPayload);

    if (!payloadResult.success) {
        throw createInvalidCursorError();
    }

    const payload = payloadResult.data;

    if (payload.expiresAt <= Date.now()) {
        throw createStaleCursorError();
    }

    if (payload.queryHash !== expectedQueryHash) {
        throw createStaleCursorError();
    }

    return payload;
}
