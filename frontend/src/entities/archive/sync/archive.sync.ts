import { DestroyRef, inject, Service } from "@angular/core";
import { QueryClient } from "@tanstack/angular-query";

import { SseBrokerService } from "#app/shared/services/sse-broker.service";

import {
    ArchiveChangedPayloadSchema,
    ArchiveDeletedPayloadSchema,
} from "./archive.event";
import { archiveQueryKey } from "../query/archive.key";
import { registerArchiveCursorRecovery } from "./archive-cursor-recovery";

@Service()
export class ArchiveSync {
    private readonly queryClient = inject(QueryClient);
    private readonly sseBrokerService = inject(SseBrokerService);
    private readonly destroyRef = inject(DestroyRef);

    constructor() {
        this.destroyRef.onDestroy(
            registerArchiveCursorRecovery(this.queryClient),
        );
        const streamUrl = "/api/v1/stream";

        const refreshArchive = () => {
            void this.queryClient.invalidateQueries({
                queryKey: archiveQueryKey,
            });
        };

        const unregisterChanged = this.sseBrokerService.registerHandler(
            streamUrl,
            "ARCHIVE_CHANGED",
            (payload) => {
                if (ArchiveChangedPayloadSchema.safeParse(payload).success)
                    refreshArchive();
            },
        );
        const unregisterDeleted = this.sseBrokerService.registerHandler(
            streamUrl,
            "ARCHIVE_DELETED",
            (payload) => {
                if (ArchiveDeletedPayloadSchema.safeParse(payload).success)
                    refreshArchive();
            },
        );
        const unregisterGraphChanged = this.sseBrokerService.registerHandler(
            streamUrl,
            "GRAPH_CHANGED",
            refreshArchive,
        );

        this.sseBrokerService.listen(streamUrl);

        this.destroyRef.onDestroy(() => {
            unregisterChanged();
            unregisterDeleted();
            unregisterGraphChanged();
        });
    }
}
