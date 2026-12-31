import { HTTPException } from "hono/http-exception";
import { Pool } from "pg";

import { postgresConfig } from "#app/config/postgres.js";
import { logger } from "#app/infrastructure/logger/index.js";

import type { TransferLock } from "./tus.types.js";

const acquireLockQuery = `
    SELECT pg_try_advisory_lock(
        hashtextextended($1, 0)
    ) AS acquired
`;

const releaseLockQuery = `
    SELECT pg_advisory_unlock(
        hashtextextended($1, 0)
    ) AS released
`;

function createLockUnavailableError() {
    return new HTTPException(503, {
        message: "傳輸鎖服務暫時無法使用",
    });
}

// Keep streaming connections separate from Prisma's short transactions.
export function createTransferLock() {
    const pool = new Pool({
        ...postgresConfig,
        connectionTimeoutMillis: 5_000,
    });

    pool.on("error", (error) => {
        logger.warn({ err: error }, "閒置傳輸鎖連線異常");
    });

    const withLock: TransferLock = async (id, run) => {
        const client = await pool.connect().catch((error: unknown) => {
            logger.warn({ err: error, tusId: id }, "無法取得傳輸鎖連線");

            throw createLockUnavailableError();
        });

        const controller = new AbortController();
        const { signal } = controller;

        let canReuseConnection = false;

        const onError = (error: Error) => {
            controller.abort(error);

            logger.warn({ err: error, tusId: id }, "傳輸鎖連線中斷");
        };

        const onEnd = () => {
            controller.abort();
        };

        client.on("error", onError);
        client.on("end", onEnd);

        async function releaseLock() {
            if (signal.aborted) {
                return;
            }

            try {
                const result = await client.query<{
                    released: boolean;
                }>(releaseLockQuery, [id]);

                canReuseConnection = result.rows[0]?.released === true;

                if (!canReuseConnection) {
                    logger.warn({ tusId: id }, "傳輸鎖解除結果異常");
                }
            } catch (error) {
                logger.warn({ err: error, tusId: id }, "無法解除傳輸鎖");
            }
        }

        try {
            const lockResult = await client
                .query<{ acquired: boolean }>(acquireLockQuery, [id])
                .catch((error: unknown) => {
                    logger.warn({ err: error, tusId: id }, "無法取得傳輸鎖");

                    throw createLockUnavailableError();
                });

            if (signal.aborted) {
                throw createLockUnavailableError();
            }

            const acquired = lockResult.rows[0]?.acquired;

            if (acquired === false) {
                canReuseConnection = true;
                return;
            }

            if (acquired !== true) {
                throw new Error("INVALID_TRANSFER_LOCK_RESULT");
            }

            const result = await run(signal).finally(releaseLock);

            if (signal.aborted) {
                throw createLockUnavailableError();
            }

            return result;
        } finally {
            client.removeListener("error", onError);
            client.removeListener("end", onEnd);

            client.release(!canReuseConnection || signal.aborted);
        }
    };

    return {
        withLock,
        close: () => pool.end(),
    };
}
