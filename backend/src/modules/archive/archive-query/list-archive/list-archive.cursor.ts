import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import { env } from "#app/config/env.js";

import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import { ArchiveQueryRevisionSchema } from "./list-archive.revision.js";

const CURSOR_VERSION = 1;
const CURSOR_TTL_MS = 30 * 60 * 1000;

const ArchiveCursorDirectionSchema = z.enum(["NEXT", "PREVIOUS"]);

const ArchiveCursorPositionSchema = z.object({
    archiveId: z.uuid(),
    valueList: z.string().nullable().array(),
});

const ArchiveCursorPayloadSchema = z.object({
    version: z.literal(CURSOR_VERSION),
    queryHash: z.string().regex(/^[a-f0-9]{64}$/),
    revision: ArchiveQueryRevisionSchema,
    direction: ArchiveCursorDirectionSchema,
    position: ArchiveCursorPositionSchema,
    total: z.int().nonnegative(),
    expiresAt: z.int().positive(),
});

export type ArchiveCursorDirection = z.infer<
    typeof ArchiveCursorDirectionSchema
>;

type ArchiveCursorPayload = z.infer<typeof ArchiveCursorPayloadSchema>;

type CreateArchiveCursorInput = Omit<
    ArchiveCursorPayload,
    "version" | "expiresAt"
>;

function signCursorPayload(payload: string): Buffer {
    return createHmac("sha256", env.archiveQuery.cursorSecret)
        .update(payload)
        .digest();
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

export function createArchiveQueryHash({
    cursor,
    ...query
}: ListArchiveQuery): string {
    return createHash("sha256").update(JSON.stringify(query)).digest("hex");
}

export function encodeArchiveCursor(input: CreateArchiveCursorInput): string {
    const payload = ArchiveCursorPayloadSchema.parse({
        ...input,
        version: CURSOR_VERSION,
        expiresAt: Date.now() + CURSOR_TTL_MS,
    });

    const encodedPayload = Buffer.from(
        JSON.stringify(payload),
        "utf8",
    ).toString("base64url");

    const signature = signCursorPayload(encodedPayload).toString("base64url");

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

    const expectedSignature = signCursorPayload(encodedPayload);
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

    const result = ArchiveCursorPayloadSchema.safeParse(parsedPayload);

    if (!result.success) {
        throw createInvalidCursorError();
    }

    const payload = result.data;

    if (
        payload.expiresAt <= Date.now() ||
        payload.queryHash !== expectedQueryHash
    ) {
        throw createStaleCursorError();
    }

    return payload;
}
