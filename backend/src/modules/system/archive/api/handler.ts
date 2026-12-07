import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import {
    archiveDownloadProcessor,
    archiveRawProcessor,
} from "../core/processor.js";
import { createContentDisposition } from "./helper/content-disposition.js";
import { streamFile } from "./helper/stream-file.js";
import { downloadRoute, rawRoute } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveRaw = app.openapi(rawRoute, async (c) => {
    const { fileId } = c.req.valid("param");

    const result = await archiveRawProcessor(fileId);

    if (!result) {
        return c.json({ error: "File not accessible" }, 404);
    }

    c.header("Content-Type", result.mimeType);
    c.header("Cache-Control", "max-age=86400, immutable");

    return streamFile(
        c,
        result.filePath,
        c.req.header("Range"),
        c.req.header("If-Range"),
    );
});

export const handleArchiveDownload = app.openapi(downloadRoute, async (c) => {
    const { fileId } = c.req.valid("param");

    const result = await archiveDownloadProcessor(fileId);

    if (!result) {
        return c.json({ error: "File not accessible" }, 404);
    }

    c.header("Content-Type", result.mimeType);
    c.header(
        "Content-Disposition",
        createContentDisposition(result.originalName || "download"),
    );

    return streamFile(
        c,
        result.filePath,
        c.req.header("Range"),
        c.req.header("If-Range"),
    );
});
