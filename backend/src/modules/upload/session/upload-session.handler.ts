import type { z } from "@hono/zod-openapi";

import { createRouter } from "#app/infrastructure/http/router.js";

import {
    cancelSessionRoute,
    closeSessionRoute,
    createSessionRoute,
    getSessionDetailRoute,
    getSessionRoute,
    listSessionRoute,
} from "./upload-session.route.js";
import type { sessionDetailResponse } from "./upload-session.schema.js";
import {
    cancelUploadSession,
    closeUploadSession,
    createUploadSession,
    getUploadSession,
    getUploadSessionDetail,
    listUploadSessions,
} from "./upload-session.service.js";

export function createSessionRouter(lifecycle: {
    getSummary: (
        sessionId: string,
    ) => Promise<
        Pick<
            z.infer<typeof sessionDetailResponse>,
            | "planCount"
            | "preparationStatus"
            | "currentExecution"
            | "resourceProtected"
        >
    >;
    hasActiveExecution: Parameters<typeof closeUploadSession>[1];
}) {
    return createRouter()
        .openapi(createSessionRoute, async (c) =>
            c.json(await createUploadSession(), 201),
        )
        .openapi(listSessionRoute, async (c) => {
            const { page, pageSize, status } = c.req.valid("json");
            return c.json(
                await listUploadSessions(page, pageSize, status),
                200,
            );
        })
        .openapi(getSessionRoute, async (c) => {
            const { sessionId } = c.req.valid("param");
            return c.json(await getUploadSession(sessionId), 200);
        })
        .openapi(getSessionDetailRoute, async (c) => {
            const { sessionId } = c.req.valid("param");
            return c.json(
                await getUploadSessionDetail(sessionId, lifecycle.getSummary),
                200,
            );
        })
        .openapi(closeSessionRoute, async (c) => {
            const { sessionId } = c.req.valid("param");
            return c.json(
                await closeUploadSession(
                    sessionId,
                    lifecycle.hasActiveExecution,
                ),
                200,
            );
        })
        .openapi(cancelSessionRoute, async (c) => {
            const { sessionId } = c.req.valid("param");
            return c.json(
                await cancelUploadSession(
                    sessionId,
                    lifecycle.hasActiveExecution,
                ),
                200,
            );
        });
}
