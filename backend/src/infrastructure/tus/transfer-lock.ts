import { Pool } from "pg";

import { postgresConfig } from "#app/config/postgres.js";

import type { TransferLock } from "./tus-server.js";

// Keep streaming connections separate from Prisma's short transactions.
// Session advisory locks are released by PostgreSQL on disconnect.
export function createTransferLock() {
    const pool = new Pool(postgresConfig);
    const withLock: TransferLock = async (id, run) => {
        const client = await pool.connect();
        let reusable = false;
        try {
            const result = await client.query<{ acquired: boolean }>(
                "SELECT pg_try_advisory_lock(hashtextextended($1, 0)) AS acquired",
                [id],
            );
            if (!result.rows[0].acquired) {
                reusable = true;
                return;
            }
            try {
                return await run();
            } finally {
                await client.query(
                    "SELECT pg_advisory_unlock(hashtextextended($1, 0))",
                    [id],
                );
                reusable = true;
            }
        } finally {
            client.release(!reusable);
        }
    };
    return { withLock, close: () => pool.end() };
}
