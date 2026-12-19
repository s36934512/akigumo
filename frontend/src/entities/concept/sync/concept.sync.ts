import { DestroyRef, inject, Service } from "@angular/core";
import { QueryClient } from "@tanstack/angular-query";

import { SseBrokerService } from "#app/shared/services/sse-broker.service";

import { conceptQueryKey } from "../query/concept.key";
import {
    ConceptDeletedPayloadSchema,
    GraphChangedPayloadSchema,
} from "./concept.event";

@Service()
export class ConceptSync {
    private readonly queryClient = inject(QueryClient);
    private readonly sseBrokerService = inject(SseBrokerService);
    private readonly destroyRef = inject(DestroyRef);

    constructor() {
        const streamUrl = "/api/v1/stream";

        const refreshConcept = () => {
            void this.queryClient.invalidateQueries({
                queryKey: conceptQueryKey,
            });
            void this.queryClient.invalidateQueries({ queryKey: ["search"] });
        };
        const unregisterDeleted = this.sseBrokerService.registerHandler(
            streamUrl,
            "CONCEPT_DELETED",
            (payload) => {
                if (ConceptDeletedPayloadSchema.safeParse(payload).success)
                    refreshConcept();
            },
        );
        const unregisterGraphChanged = this.sseBrokerService.registerHandler(
            streamUrl,
            "GRAPH_CHANGED",
            (payload) => {
                if (GraphChangedPayloadSchema.safeParse(payload).success)
                    refreshConcept();
            },
        );

        this.sseBrokerService.listen(streamUrl);

        this.destroyRef.onDestroy(() => {
            unregisterDeleted();
            unregisterGraphChanged();
        });
    }
}
