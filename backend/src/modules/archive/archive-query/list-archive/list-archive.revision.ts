import { HTTPException } from "hono/http-exception";
import type { ManagedTransaction } from "neo4j-driver";
import { z } from "zod";

import {
    type GraphRevision,
    readGraphRevision,
} from "#app/modules/graph/graph-revision.js";

export async function readArchiveRevision(
    tx: ManagedTransaction,
): Promise<GraphRevision> {
    try {
        return await readGraphRevision(tx);
    } catch (error) {
        if (!(error instanceof z.ZodError)) {
            throw error;
        }

        throw new HTTPException(503, {
            message: "ARCHIVE_PROJECTION_STALE",
            cause: error,
        });
    }
}

export function assertArchiveQueryRevision(
    expected: GraphRevision,
    actual: GraphRevision,
) {
    if (expected !== actual) {
        throw new HTTPException(409, {
            message: "CURSOR_STALE",
        });
    }
}
