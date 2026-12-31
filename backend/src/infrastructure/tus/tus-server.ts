import { randomUUID } from "node:crypto";
import { EVENTS, Server } from "@tus/server";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type {
    TransferLock,
    TransferMonitor,
    TusLifecycle,
} from "./tus.types.js";
import { TransferRequestServer } from "./tus-request-server.js";
import { TransferStore } from "./tus-store.js";

const tusId = z.uuidv4();

export function createTusServer(
    path: string,
    directory: string,
    lifecycle: TusLifecycle,
    withLock: TransferLock,
) {
    const store = new TransferStore(directory, lifecycle);

    const reject = (status: number) =>
        new Response(null, {
            status,
            headers: {
                "Tus-Resumable": "1.0.0",
            },
        });

    async function handleWeb(request: Request, resourceId?: string) {
        const { method } = request;

        if (method === "OPTIONS") {
            return new Server({
                path,
                datastore: store,
            }).handleWeb(request);
        }

        if (
            resourceId === undefined
                ? method !== "POST"
                : !["HEAD", "PATCH"].includes(method)
        ) {
            return reject(405);
        }

        const id = resourceId ?? randomUUID();

        if (!tusId.safeParse(id).success) {
            return reject(404);
        }

        if (
            method === "POST" &&
            (request.headers.has("transfer-encoding") ||
                Number(request.headers.get("content-length")) !== 0 ||
                request.headers.has("content-type") ||
                !/^\d+$/.test(request.headers.get("upload-length") ?? ""))
        ) {
            return reject(400);
        }

        const response = await withLock(id, async (lockSignal) => {
            let monitor: TransferMonitor | undefined;
            let stopping: Promise<void> | undefined;

            function stopMonitoring(): Promise<void> {
                if (stopping) {
                    return stopping;
                }

                const activeMonitor = monitor;
                monitor = undefined;

                if (!activeMonitor) {
                    return Promise.resolve();
                }

                stopping = Promise.resolve().then(() => activeMonitor.stop());

                return stopping;
            }

            const server = new TransferRequestServer({
                path,
                datastore: store,
                relativeLocation: true,
                maxSize: Number.MAX_SAFE_INTEGER,
                namingFunction: () => id,
                getFileIdFromRequest: () => id,

                async onIncomingRequest(_, key) {
                    if (method !== "HEAD" && method !== "PATCH") {
                        return;
                    }

                    if (lockSignal.aborted) {
                        throw new HTTPException(503, {
                            message: "傳輸鎖連線中斷",
                        });
                    }

                    const upload = await store.getUpload(key);

                    monitor = await lifecycle.authorize(
                        upload,
                        method,
                        (status) => server.abortTransfer(status),
                    );
                },

                async onUploadFinish(_, upload) {
                    // Wait for any in-flight authorization
                    // before publishing.
                    await stopMonitoring();

                    if (server.abortStatus !== undefined) {
                        throw new HTTPException(server.abortStatus, {
                            message: "傳輸已中止",
                        });
                    }

                    await lifecycle.finish(upload);

                    return {};
                },

                onResponseError(_, error) {
                    if (error instanceof HTTPException) {
                        return {
                            status_code: error.status,
                            body: error.message,
                        };
                    }

                    if (error instanceof Error && !("status_code" in error)) {
                        return {
                            status_code: 500,
                            body: "Transfer failed",
                        };
                    }
                },
            });

            const onProgress = () => monitor?.onProgress();

            if (method === "PATCH") {
                server.on(EVENTS.POST_RECEIVE, onProgress);
            }

            const onLockLost = () => server.abortTransfer(503);

            lockSignal.addEventListener("abort", onLockLost, { once: true });

            try {
                if (lockSignal.aborted) {
                    return reject(503);
                }

                const result = await server.handleWeb(request);

                await stopMonitoring();

                if (server.abortStatus === undefined) {
                    return result;
                }

                const aborted = reject(server.abortStatus);

                aborted.headers.set("Connection", "close");

                return aborted;
            } finally {
                server.off(EVENTS.POST_RECEIVE, onProgress);

                try {
                    await stopMonitoring();
                } finally {
                    lockSignal.removeEventListener("abort", onLockLost);
                }
            }
        }).catch((error: unknown) => {
            if (error instanceof HTTPException) {
                return reject(error.status);
            }

            throw error;
        });

        return response ?? reject(423);
    }

    return {
        handleWeb,
        store,
        withLock,
        finish: lifecycle.finish,
    };
}

export type TusTransport = ReturnType<typeof createTusServer>;
