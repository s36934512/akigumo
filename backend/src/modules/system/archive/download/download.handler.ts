import { createRouter } from "#app/infrastructure/http/router.js";

import { streamFile } from "../shared/file.stream.js";
import { createContentDisposition } from "./download.content-disposition.js";
import { archiveDownloadProcessor } from "./download.processor.js";
import { downloadRoute } from "./download.route.js";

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
