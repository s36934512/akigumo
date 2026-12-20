import { HttpErrorResponse } from "@angular/common/http";
import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { ArchiveCollectionQuery } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveReorderBody } from "#app/shared/api/model";

export class ArchiveOrderUnconfirmedError extends Error {}
class ArchiveOrderRejectedError extends Error {}

export function injectReorderArchiveMutation() {
    const api = inject(DefaultService);
    const collection = inject(ArchiveCollectionQuery);

    return injectMutation(() => ({
        retry: false,
        networkMode: "always",
        mutationFn: async (input: PostApiV1ArchiveReorderBody) => {
            // 202 only confirms submission. Wait for the graph transaction.
            const receipt = await api.postApiV1ArchiveReorder(input);
            for (let attempt = 0; attempt < 60; attempt++) {
                const result = await api
                    .getApiV1ArchiveReorderWorkflowId(receipt.workflowId)
                    .catch((cause: unknown) => {
                        throw new ArchiveOrderUnconfirmedError(
                            "Status unavailable",
                            { cause },
                        );
                    });
                if (result.status === "SUCCESS") return receipt;
                if (result.status === "FAILED")
                    throw new ArchiveOrderRejectedError();
                await new Promise((resolve) =>
                    setTimeout(resolve, Math.min(1000, 200 * (attempt + 1))),
                );
            }
            throw new ArchiveOrderUnconfirmedError("Status timeout");
        },
        onSettled: async (receipt, error, input) => {
            // Preserve the last confirmed page on transport failure. A rejected
            // snapshot, including a conflict in the worker, needs fresh cursors.
            if (
                receipt ||
                error instanceof ArchiveOrderRejectedError ||
                (error instanceof HttpErrorResponse && error.status === 409)
            ) {
                await collection.resetOrder(input.parent);
            }
        },
    }));
}
