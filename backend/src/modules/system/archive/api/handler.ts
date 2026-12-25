import { createRouter } from "#app/infrastructure/http/router.js";

import {
    archiveDownloadProcessor,
    archiveRawProcessor,
} from "../core/processor.js";
import { createContentDisposition } from "./helper/content-disposition.js";
import { streamFile } from "./helper/stream-file.js";
import { downloadRoute, rawRoute } from "./route.js";

export const archiveRawRouter = createRouter().openapi(rawRoute, async (c) => {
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

export const archiveDownloadRouter = createRouter().openapi(
    downloadRoute,
    async (c) => {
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
    },
);
