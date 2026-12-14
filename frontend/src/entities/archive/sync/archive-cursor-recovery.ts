import type { QueryClient } from "@tanstack/angular-query";

import { ArchiveCursorError } from "../api/archive.api";
import { archiveQueryKey } from "../query/archive.key";

export function registerArchiveCursorRecovery(client: QueryClient) {
    // ArchiveApi only classifies failures with a non-null cursor as recoverable.
    return client.getQueryCache().subscribe((event) => {
        if (
            event.type === "updated" &&
            event.action.type === "error" &&
            event.action.error instanceof ArchiveCursorError &&
            event.query.queryKey[0] === archiveQueryKey[0]
        ) {
            void client.resetQueries({
                queryKey: event.query.queryKey,
                exact: true,
            });
        }
    });
}
