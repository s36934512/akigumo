import { createRouter } from "#app/infrastructure/http/router.js";

import {
    cancelSessionRoute,
    closeSessionRoute,
    createSessionRoute,
    getSessionDetailRoute,
    getSessionRoute,
    listSessionRoute,
} from "./staging-session.route.js";
import type { SessionSummary } from "./staging-session.schema.js";
import {
    endStagingSession,
    createStagingSession,
    getStagingSession,
    getStagingSessionDetail,
    listStagingSessions,
} from "./staging-session.service.js";

export interface SessionLifecycle {
    getSummary: (sessionId: string) => Promise<SessionSummary>;
}

export function createSessionRouter(lifecycle: SessionLifecycle) {
    return createRouter()
        .openapi(createSessionRoute, async (c) =>
            c.json(await createStagingSession(), 201),
        )

        .openapi(listSessionRoute, async (c) => {
            const { page, pageSize, status } = c.req.valid("json");

            return c.json(
                await listStagingSessions(page, pageSize, status),
                200,
            );
        })

        .openapi(getSessionRoute, async (c) => {
            const { sessionId } = c.req.valid("param");

            return c.json(await getStagingSession(sessionId), 200);
        })

        .openapi(getSessionDetailRoute, async (c) => {
            const { sessionId } = c.req.valid("param");

            return c.json(
                await getStagingSessionDetail(sessionId, lifecycle.getSummary),
                200,
            );
        })

        .openapi(closeSessionRoute, async (c) => {
            const { sessionId } = c.req.valid("param");

            return c.json(
                await endStagingSession(sessionId, "CLOSED"),
                200,
            );
        })

        .openapi(cancelSessionRoute, async (c) => {
            const { sessionId } = c.req.valid("param");

            return c.json(
                await endStagingSession(sessionId, "CANCELLED"),
                200,
            );
        });
}
