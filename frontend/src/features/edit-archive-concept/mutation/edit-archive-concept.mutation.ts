import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";
import { ArchiveSync } from "#app/entities/archive";
import { ConceptSync } from "#app/entities/concept";
import { DefaultService } from "#app/shared/api";
import type { PatchApiV1ArchiveConceptBatchBody } from "#app/shared/api/model";

interface Submission extends PatchApiV1ArchiveConceptBatchBody {
    workflowId: string | null;
    accepted: (workflowId: string) => void;
}

export function injectEditArchiveConceptMutation() {
    const api = inject(DefaultService);
    const archiveSync = inject(ArchiveSync);
    const conceptSync = inject(ConceptSync);
    return injectMutation(() => ({
        retry: false,
        networkMode: "always",
        mutationFn: async ({ changeList, workflowId, accepted }: Submission) => {
            if (!changeList.length) throw new Error("Empty change list");
            const id =
                workflowId ?? (await api.patchApiV1ArchiveConceptBatch({ changeList })).workflowId;
            accepted(id);
            for (let attempt = 0; attempt < 60; attempt++) {
                const result = await api.getApiV1ArchiveConceptBatchWorkflowId(id);
                if (result.status === "FAILED") return false;
                if (result.status === "SUCCESS") {
                    const association = {
                        workflowId: id,
                        archiveIdList: changeList.map((item) => item.archiveId),
                        conceptIdList: [
                            ...new Set(
                                changeList.flatMap((item) => [
                                    ...item.addConceptIdList,
                                    ...item.removeConceptIdList,
                                ]),
                            ),
                        ],
                    };
                    archiveSync.refreshAssociation(association);
                    conceptSync.refreshAssociation(association);
                    return true;
                }
                await new Promise((resolve) =>
                    setTimeout(resolve, Math.min(1000, 200 * (attempt + 1))),
                );
            }
            throw new Error("Status timeout");
        },
    }));
}
