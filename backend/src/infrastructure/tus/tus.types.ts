import type { Upload } from "@tus/server";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export type AbortTransfer = (status: ContentfulStatusCode) => void;

export interface TransferMonitor {
    onProgress(): void;
    stop(): Promise<void>;
}

export interface TusLifecycle {
    bind(upload: Upload): Promise<void>;

    authorize(
        upload: Upload,
        method: "HEAD" | "PATCH",
        abortTransfer: AbortTransfer,
    ): Promise<TransferMonitor | undefined>;

    finish(upload: Upload): Promise<void>;

    isBound(upload: Upload): Promise<boolean>;
}

export type TransferLock = <T>(
    id: string,
    run: (signal: AbortSignal) => Promise<T>,
) => Promise<T | undefined>;
