import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";
import fs from "fs-extra";
import { stream } from "hono/streaming";

import {
    archiveDownloadProcessor,
    archiveServeProcessor,
} from "../core/processor.js";
import { downloadRoute, rawRoute } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveServe = app.openapi(rawRoute, async (c) => {
    const { fileId } = c.req.valid("param");

    const result = await archiveServeProcessor(fileId);

    if (!result) {
        return c.json({ error: "File not accessible" }, 404);
    }

    return stream(c, async (stream) => {
        c.header("Content-Type", result.mimeType);
        c.header("Cache-Control", "max-age=86400, immutable");

        const fileStream = fs.createReadStream(result.filePath);

        stream.onAbort(() => {
            fileStream.destroy();
        });

        for await (const chunk of fileStream) {
            await stream.write(chunk);
        }
    });
});

export const handleArchiveDownload = app.openapi(downloadRoute, async (c) => {
    const { fileId } = c.req.valid("param");

    const result = await archiveDownloadProcessor(fileId);

    if (!result) {
        return c.json({ error: "File not accessible" }, 404);
    }

    const filename = result.originalName || "download";
    const fallbackName = filename
        .replace(/[^\x20-\x7E]/g, "_")
        .replace(/["\\]/g, "_");

    const encodedName = encodeURIComponent(filename).replace(
        /['()*]/g,
        (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    );

    c.header("Content-Type", result.mimeType);
    c.header(
        "Content-Disposition",
        `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`,
    );

    return stream(c, async (stream) => {
        const fileStream = fs.createReadStream(result.filePath);

        stream.onAbort(() => {
            fileStream.destroy();
        });

        for await (const chunk of fileStream) {
            await stream.write(chunk);
        }
    });
});
