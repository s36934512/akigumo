import { HTTPException } from "hono/http-exception";
import neo4j, { type ManagedTransaction } from "neo4j-driver";
import { z } from "zod";

import { matchRoot } from "#app/modules/graph/cypher/archive.js";

export const ArchiveQueryRevisionSchema = z.string().regex(/^(0|[1-9]\d*)$/);

export function createArchiveQueryRevision(value: unknown) {
    const result = ArchiveQueryRevisionSchema.safeParse(
        neo4j.isInt(value) ||
            typeof value === "bigint" ||
            (typeof value === "number" && Number.isSafeInteger(value))
            ? String(value)
            : value,
    );

    if (!result.success) {
        throw new HTTPException(503, { message: "ARCHIVE_PROJECTION_STALE" });
    }

    return result.data;
}

export async function readArchiveRevision(tx: ManagedTransaction) {
    const { records } = await tx.run(
        `${matchRoot("root")} RETURN root._globalRevision AS revision`,
    );

    return createArchiveQueryRevision(
        records.length === 1 ? records[0].get("revision") : null,
    );
}

export function assertArchiveQueryRevision(expected: string, actual: string) {
    if (expected !== actual) {
        throw new HTTPException(409, { message: "CURSOR_STALE" });
    }
}
