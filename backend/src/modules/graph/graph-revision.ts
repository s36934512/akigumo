import neo4j, { type ManagedTransaction } from "neo4j-driver";
import { z } from "zod";

import { matchRoot } from "./cypher/archive.js";

export const GraphRevisionSchema = z.string().regex(/^(0|[1-9]\d*)$/);

export type GraphRevision = z.infer<typeof GraphRevisionSchema>;

export function parseGraphRevision(value: unknown): GraphRevision {
    return GraphRevisionSchema.parse(
        neo4j.isInt(value) ||
            typeof value === "bigint" ||
            (typeof value === "number" && Number.isSafeInteger(value))
            ? String(value)
            : value,
    );
}

export async function readGraphRevision(
    tx: ManagedTransaction,
): Promise<GraphRevision> {
    const { records } = await tx.run(`
        ${matchRoot("root")}
        RETURN root._globalRevision AS revision
    `);

    return parseGraphRevision(
        records.length === 1 ? records[0].get("revision") : null,
    );
}
