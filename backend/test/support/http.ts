import { once } from "node:events";
import { serve } from "@hono/node-server";
import { beforeAll, expect } from "vitest";

import { bootstrap } from "#app/app/bootstrap.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { WorkflowResponseSchema } from "#app/shared/schema/workflow-response.js";

export function useBackend() {
    let baseUrl: string;
    beforeAll(async () => {
        const runtime = await bootstrap();
        const server = serve({
            fetch: runtime.app.fetch,
            hostname: "127.0.0.1",
            port: 0,
        });
        await once(server, "listening");
        const address = server.address();
        if (!address || typeof address === "string")
            throw new Error("HTTP port missing");
        baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
        return async () => {
            const closed = once(server, "close");
            server.close();
            await closed;
            await runtime.stop();
        };
    });
    function get(path: string, headers?: Record<string, string>) {
        return fetch(baseUrl + path, { headers });
    }
    function send(path: string, input: unknown, method = "POST") {
        return fetch(baseUrl + path, {
            method,
            headers: { "content-type": "application/json" },
            body: JSON.stringify(input),
        });
    }
    async function submit(path: string, input: unknown, method = "POST") {
        const response = await send(path, input, method);
        expect(response.status).toBe(202);
        const { workflowId } = WorkflowResponseSchema.parse(
            await response.json(),
        );
        const where = { id: workflowId };
        await expect
            .poll(
                async () => {
                    const state = await prisma.workflowState.findUniqueOrThrow({
                        where,
                    });
                    return (
                        state.lastError ||
                        (["FAILED", "SUCCESS"].includes(state.status)
                            ? state.status
                            : null)
                    );
                },
                {
                    timeout: 15000,
                    interval: 100,
                    message: `Workflow did not finish: ${path}`,
                },
            )
            .toBeTruthy();
        return prisma.workflowState.findUniqueOrThrow({ where });
    }
    return { get, send, submit };
}
