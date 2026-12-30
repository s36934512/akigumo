import type { Upload } from "@tus/server";
import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import type { TusLifecycle } from "#app/infrastructure/tus/tus-server.js";

import {
    idleTimeoutMs,
    touchUploadSession,
} from "../session/upload-session.service.js";
import {
    bindUploadTransfer,
    type EnqueueAnalysis,
    getTransferBinding,
    publishTransfer,
} from "./upload-receive.service.js";

async function authorizeTransfer(upload: Upload, method: string) {
    const binding = getTransferBinding(upload);
    const refresh = () =>
        prisma.$transaction(async (tx) => {
            await touchUploadSession(tx, binding.sessionId);

            const item = await tx.uploadItem.findFirst({
                where: binding,
                select: {
                    status: true,
                    physicalPath: true,
                },
            });

            const published = item?.physicalPath && item.status !== "REMOVED";

            if (
                !item ||
                (item.status !== "RECEIVING" &&
                    !(method === "HEAD" && published))
            )
                throw new HTTPException(409, { message: "傳輸已失效" });
        });

    await refresh();

    // tus emits throttled POST_RECEIVE events only while bytes are arriving.
    const refreshInterval = Math.min(idleTimeoutMs / 3, 60_000);
    let nextRefresh = Date.now() + refreshInterval;

    return () => {
        if (Date.now() < nextRefresh) return;

        nextRefresh = Date.now() + refreshInterval;
        void refresh().catch((error) => {
            if (error instanceof HTTPException) nextRefresh = Infinity;
            logger.warn(
                { err: error, transferId: upload.id },
                "無法延長傳輸期限",
            );
        });
    };
}

export function createReceiveLifecycle(
    enqueueAnalysis: EnqueueAnalysis,
): TusLifecycle {
    return {
        bind: bindUploadTransfer,
        authorize: authorizeTransfer,
        finish: (upload) => publishTransfer(upload, enqueueAnalysis),
        async isBound(transferId) {
            return !!(await prisma.uploadItem.findUnique({
                where: {
                    transferId,
                },
                select: {
                    id: true,
                },
            }));
        },
    };
}
