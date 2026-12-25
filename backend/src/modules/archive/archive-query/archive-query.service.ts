import { assertNever } from "#app/utils/assert-never.js";

import type {
    ArchiveQueryRequest,
    ArchiveQueryResponse,
} from "./archive-query.schema.js";
import { listArchive } from "./list-archive/list-archive.service.js";

export async function queryArchive(
    request: ArchiveQueryRequest,
): Promise<ArchiveQueryResponse> {
    const { query } = request;

    switch (query.type) {
        case "LIST_ARCHIVE":
            return {
                type: "LIST_ARCHIVE",
                data: await listArchive(query),
            };

        default:
            return assertNever(
                `Unsupported archive query: ${JSON.stringify(query)}`,
            );
    }
}
