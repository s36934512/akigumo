import { createRouter } from "#app/infrastructure/http/router.js";

import { getFileMetadata } from "../shared/file.service.js";
import { streamFile } from "../shared/file.stream.js";
import { rawRoute } from "./raw.route.js";

export const archiveRawRouter = createRouter().openapi(rawRoute, async (c) => {
    const { fileId } = c.req.valid("param");

    const metadata = await getFileMetadata(fileId);

    if (!metadata) {
        return c.json({ error: "File not accessible" }, 404);
    }

    const response = await streamFile(
        c,
        metadata.physicalPath,
        c.req.header("Range"),
        c.req.header("If-Range"),
    );

    if (response.status === 200 || response.status === 206) {
        response.headers.set("Content-Type", metadata.mimeType);
    }

    response.headers.set("X-Content-Type-Options", "nosniff");

    response.headers.set(
        "Content-Security-Policy",
        "default-src 'none'; sandbox",
    );

    response.headers.set("Cache-Control", "private, no-cache");

    return response;
});
