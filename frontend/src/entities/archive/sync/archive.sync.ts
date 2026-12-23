import { DestroyRef, inject, Service } from "@angular/core";
import { QueryClient } from "@tanstack/angular-query";
import { z } from "zod";
import {
    AssociationEventSchema,
    createAssociationHandler,
} from "#app/shared/model/association-change";
import { SseBrokerService } from "#app/shared/services/sse-broker.service";

import { archiveQueryKey } from "../query/archive.key";
import {
    ArchiveChangedPayloadSchema,
    ArchiveDeletedPayloadSchema,
} from "./archive.event";
import { registerArchiveCursorRecovery } from "./archive-cursor-recovery";

@Service()
export class ArchiveSync {
    private readonly queryClient = inject(QueryClient);
    private readonly sseBrokerService = inject(SseBrokerService);
    private readonly destroyRef = inject(DestroyRef);

    readonly refreshAssociation = createAssociationHandler(
        ({ archiveIdList, conceptIdList }) => {
            const archiveSet = new Set(archiveIdList);
            const conceptSet = new Set(conceptIdList);
            void this.queryClient.invalidateQueries({
                queryKey: archiveQueryKey,
                predicate: ({ queryKey: [, type, key] }) => {
                    if (type === "detail") return archiveSet.has(String(key));
                    if (type === "reference")
                        return conceptSet.has(String(key));
                    // The graph revision also invalidates cursors without concept projections.
                    return (
                        type === "collection" || type === "infinite-collection"
                    );
                },
            });
        },
    );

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
                const event = ArchiveChangedPayloadSchema.safeParse(payload);
                if (event.success) {
                    refreshArchive();
                    if (event.data.upload)
                        void this.queryClient.invalidateQueries({
                            queryKey: ["statistics"],
                        });
                }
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
            (payload) => {
                const change = z
                    .object({ equivalence: z.uuid().array() })
                    .safeParse(payload);
                if (change.success) {
                    const affectedSet = new Set(change.data.equivalence);
                    void this.queryClient.invalidateQueries({
                        queryKey: archiveQueryKey,
                        predicate: ({ queryKey: [, type, key, expanded] }) => {
                            if (type === "reference")
                                return (
                                    expanded === true &&
                                    affectedSet.has(String(key))
                                );
                            return (
                                typeof key === "object" &&
                                key !== null &&
                                "includeEquivalent" in key &&
                                key.includeEquivalent === true
                            );
                        },
                    });
                    return;
                }
                const event = AssociationEventSchema.safeParse(payload);
                if (event.success)
                    this.refreshAssociation(event.data.association);
                else refreshArchive();
            },
        );

        this.sseBrokerService.listen(streamUrl);

        this.destroyRef.onDestroy(() => {
            unregisterChanged();
            unregisterDeleted();
            unregisterGraphChanged();
        });
    }
}
