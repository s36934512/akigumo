import { createRouter } from "#app/infrastructure/http/router.js";

import { streamFile } from "../shared/file.stream.js";
import { archiveRawProcessor } from "./raw.processor.js";
import { rawRoute } from "./raw.route.js";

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
