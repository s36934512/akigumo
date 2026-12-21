import { DestroyRef, inject, Service } from "@angular/core";
import { QueryClient } from "@tanstack/angular-query";
import { z } from "zod";
import {
    AssociationEventSchema,
    createAssociationHandler,
} from "#app/shared/model/association-change";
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

    readonly refreshAssociation = createAssociationHandler(
        ({ conceptIdList }) => {
            const conceptSet = new Set(conceptIdList);
            void this.queryClient.invalidateQueries({
                queryKey: conceptQueryKey,
                predicate: ({ queryKey: [, type, id] }) =>
                    type === "root" ||
                    ((type === "relationship" || type === "neighbors") &&
                        conceptSet.has(String(id))),
            });
        },
    );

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
                const change = z
                    .object({ equivalence: z.uuid().array() })
                    .safeParse(payload);
                if (change.success) {
                    const affectedSet = new Set(change.data.equivalence);
                    void this.queryClient.invalidateQueries({
                        queryKey: conceptQueryKey,
                        predicate: ({ queryKey: [, , key] }) => {
                            if (typeof key === "string")
                                return affectedSet.has(key);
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
                else if (GraphChangedPayloadSchema.safeParse(payload).success)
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
