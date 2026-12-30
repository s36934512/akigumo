import { randomUUID } from "node:crypto";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { FileStore } from "@tus/file-store";
import { ERRORS, EVENTS, Server, type Upload } from "@tus/server";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

export interface TusLifecycle {
    bind(upload: Upload): Promise<void>;
    authorize(upload: Upload, method: string): Promise<() => void>;
    finish(upload: Upload): Promise<void>;
    isBound(id: string): Promise<boolean>;
}

export type TransferLock = <T>(
    id: string,
    run: () => Promise<T>,
) => Promise<T | undefined>;

const transferId = z.uuidv4();

// Bind only after FileStore has persisted both the data file and its metadata.
class TransferStore extends FileStore {
    constructor(
        directory: string,
        private readonly lifecycle: TusLifecycle,
    ) {
        super({ directory });
        this.extensions = ["creation"];
    }

    override async create(upload: Upload) {
        try {
            const stored = await super.create(upload);
            await this.lifecycle.bind(stored);
            return stored;
        } catch (error) {
            // A failed commit acknowledgement does not imply a rollback.
            if (!(await this.lifecycle.isBound(upload.id)))
                await this.discard(upload.id);
            throw error;
        }
    }

    async discard(id: string) {
        transferId.parse(id);
        try {
            await this.remove(id);
        } catch (error) {
            // FileStore.remove also maps permission failures to FILE_NOT_FOUND.
            if (error !== ERRORS.FILE_NOT_FOUND) throw error;
            const file = await stat(join(this.directory, id)).catch(
                (cause: NodeJS.ErrnoException) => {
                    if (cause.code !== "ENOENT") throw cause;
                },
            );
            if (file) throw error;
            await this.configstore.delete(id);
        }
    }

    async inspect(id: string) {
        transferId.parse(id);
        try {
            return await this.getUpload(id);
        } catch (error) {
            if (error === ERRORS.FILE_NO_LONGER_EXISTS) return null;
            if (error !== ERRORS.FILE_NOT_FOUND) throw error;
            // FileConfigstore.get masks I/O failures. Only confirmed loss permits deletion.
            try {
                await stat(join(this.directory, `${id}.json`));
            } catch (cause) {
                if (
                    cause instanceof Error &&
                    "code" in cause &&
                    cause.code === "ENOENT"
                )
                    return null;
                throw cause;
            }
            throw error;
        }
    }

    async listIds() {
        // configstore.list() omits half-created and half-deleted pairs.
        const entryList = await readdir(this.directory);
        return new Set(
            entryList
                .map((name) => name.replace(/\.json$/, ""))
                .filter((id) => transferId.safeParse(id).success),
        );
    }
}

export function createTusServer(
    path: string,
    directory: string,
    lifecycle: TusLifecycle,
    withLock: TransferLock,
) {
    const store = new TransferStore(directory, lifecycle);
    const reject = (status: number) =>
        new Response(null, { status, headers: { "Tus-Resumable": "1.0.0" } });

    async function handleWeb(request: Request, resourceId?: string) {
        const { method } = request;
        if (method === "OPTIONS")
            return new Server({ path, datastore: store }).handleWeb(request);
        if (
            resourceId === undefined
                ? method !== "POST"
                : !["HEAD", "PATCH"].includes(method)
        )
            return reject(405);
        const id = resourceId ?? randomUUID();
        if (!transferId.safeParse(id).success) return reject(404);
        if (
            method === "POST" &&
            (request.headers.has("transfer-encoding") ||
                Number(request.headers.get("content-length")) !== 0 ||
                request.headers.has("content-type") ||
                !/^\d+$/.test(request.headers.get("upload-length") ?? ""))
        )
            return reject(400);

        const response = await withLock(id, async () => {
            let reportProgress: (() => void) | undefined;
            const server = new Server({
                path,
                datastore: store,
                relativeLocation: true,
                maxSize: Number.MAX_SAFE_INTEGER,
                namingFunction: () => id,
                getFileIdFromRequest: () => id,
                async onIncomingRequest(_, key) {
                    if (method !== "POST")
                        reportProgress = await lifecycle.authorize(
                            await store.getUpload(key),
                            method,
                        );
                },
                async onUploadFinish(_, upload) {
                    await lifecycle.finish(upload);
                    return {};
                },
                onResponseError(_, error) {
                    if (error instanceof HTTPException)
                        return {
                            status_code: error.status,
                            body: error.message,
                        };
                    if (error instanceof Error && !("status_code" in error))
                        return { status_code: 500, body: "Transfer failed" };
                },
            });
            const onProgress = () => reportProgress?.();
            if (method === "PATCH") server.on(EVENTS.POST_RECEIVE, onProgress);
            try {
                return await server.handleWeb(request);
            } finally {
                server.off(EVENTS.POST_RECEIVE, onProgress);
            }
        });
        return response ?? reject(423);
    }

    return { handleWeb, store, withLock, finish: lifecycle.finish };
}

export type TusTransport = ReturnType<typeof createTusServer>;
