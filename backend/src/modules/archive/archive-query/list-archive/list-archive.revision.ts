import { HTTPException } from "hono/http-exception";
import { z } from "zod";

export const ArchiveQueryRevisionSchema = z.object({
    collectionRevision: z.string().regex(/^\d+$/),
    archiveDataRevision: z.string().regex(/^\d+$/),
});

export type ArchiveQueryRevision = z.infer<typeof ArchiveQueryRevisionSchema>;

export function createArchiveQueryRevision(input: {
    collectionRevision: unknown;
    archiveDataRevision: unknown;
}): ArchiveQueryRevision {
    return ArchiveQueryRevisionSchema.parse({
        collectionRevision: normalizeRevisionValue(
            input.collectionRevision,
            "collectionRevision",
        ),
        archiveDataRevision: normalizeRevisionValue(
            input.archiveDataRevision,
            "archiveDataRevision",
        ),
    });
}

function normalizeRevisionValue(value: unknown, field: string): string {
    if (typeof value === "string" && /^\d+$/.test(value)) {
        return value;
    }

    if (
        typeof value === "number" &&
        Number.isSafeInteger(value) &&
        value >= 0
    ) {
        return String(value);
    }

    if (typeof value === "bigint" && value >= 0n) {
        return value.toString();
    }

    if (
        value !== null &&
        typeof value === "object" &&
        "toString" in value &&
        typeof value.toString === "function"
    ) {
        const result = value.toString();

        if (/^\d+$/.test(result)) {
            return result;
        }
    }

    throw new Error(`Invalid revision: ${field}`);
}

export function assertArchiveQueryRevision(
    expected: ArchiveQueryRevision,
    actual: ArchiveQueryRevision,
): void {
    if (
        expected.collectionRevision !== actual.collectionRevision ||
        expected.archiveDataRevision !== actual.archiveDataRevision
    ) {
        throw new HTTPException(409, {
            message: "CURSOR_STALE",
        });
    }
}
