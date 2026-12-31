import { setTimeout as delay } from "node:timers/promises";
import type { Upload } from "@tus/server";
import { HTTPException } from "hono/http-exception";

import { logger } from "#app/infrastructure/logger/index.js";
import type {
    AbortTransfer,
    TransferMonitor,
    TusLifecycle,
} from "#app/infrastructure/tus/tus-server.js";

import {
    type TransferIdentity,
    transferFile,
    transferIdentity,
} from "./upload-receive.schema.js";
import {
    authorizeTransfer,
    bindTransfer,
    type EnqueueAnalysis,
    isTransferBound,
    publishTransfer,
} from "./upload-receive.service.js";

const accessCheckIntervalMs = 10_000;

function parseTransferIdentity(upload: Upload): TransferIdentity {
    const result = transferIdentity.safeParse(upload);

    if (!result.success) {
        throw new HTTPException(400, { message: "無效的傳輸識別碼" });
    }

    return result.data;
}

function parseTransferFile(upload: Upload) {
    const result = transferFile.safeParse(upload);

    if (!result.success) {
        throw new HTTPException(409, { message: "無效的傳輸檔案或長度" });
    }

    return result.data;
}

// A stalled PATCH emits no progress events. Recheck access until the request
// ends, but only renew the session when bytes have actually arrived.
function monitorTransfer(
    identity: TransferIdentity,
    abortTransfer: AbortTransfer,
): TransferMonitor {
    const controller = new AbortController();
    const { signal } = controller;
    let receivedData = false;

    async function monitorAccess() {
        while (!signal.aborted) {
            await delay(accessCheckIntervalMs, undefined, { signal });

            const hasActivity = receivedData;
            receivedData = false;

            await authorizeTransfer(identity, hasActivity);
        }
    }

    const monitoring = monitorAccess().catch((error: unknown) => {
        if (signal.aborted) {
            return;
        }

        if (error instanceof HTTPException) {
            abortTransfer(error.status);
            return;
        }

        logger.warn(
            { err: error, transferId: identity.transferId },
            "無法驗證傳輸權限",
        );
        abortTransfer(503);
    });

    return {
        onProgress() {
            receivedData = true;
        },

        stop() {
            controller.abort();
            return monitoring;
        },
    };
}

export function createReceiveLifecycle(
    enqueueAnalysis: EnqueueAnalysis,
): TusLifecycle {
    return {
        bind(upload) {
            const identity = parseTransferIdentity(upload);

            if (parseTransferFile(upload).offset !== 0) {
                throw new HTTPException(409, { message: "傳輸起始位置錯誤" });
            }

            return bindTransfer(identity);
        },

        async isBound(upload) {
            const identity = transferIdentity.safeParse(upload);

            return identity.success && isTransferBound(identity.data);
        },

        async authorize(upload, method, abortTransfer) {
            const identity = parseTransferIdentity(upload);
            const file = parseTransferFile(upload);

            // tus clients treat a full HEAD offset as success even if finish rolled back.
            if (method === "HEAD" && file.offset === file.size) {
                await publishTransfer(identity, file, enqueueAnalysis);

                return;
            }

            await authorizeTransfer(identity, method === "PATCH");

            if (method === "PATCH") {
                return monitorTransfer(identity, abortTransfer);
            }
        },

        finish(upload) {
            return publishTransfer(
                parseTransferIdentity(upload),
                parseTransferFile(upload),
                enqueueAnalysis,
            );
        },
    };
}
